//! Capture a completed turn for YuOrbit's project-state card.
//!
//! This runs once at `TurnComplete`, while the session still owns the pending
//! user prompt and active tool calls. No per-chunk projection is added to the
//! event hot path.

use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

use chrono::{DateTime, Utc};

use crate::acp::session_state::{
    PendingUserMessage, ToolCallOutput, ToolCallState, ToolCallStatus, ToolKind,
};
use crate::db::service::project_state_service::{ProjectTurnCapture, ProjectTurnEvidence};
use crate::models::agent::AgentType;

const MAX_EVIDENCE_PATHS: usize = 48;
const MAX_USER_REQUEST_CHARS: usize = 2_000;
const MAX_ASSISTANT_SUMMARY_CHARS: usize = 2_000;
const MAX_COMMAND_CHARS: usize = 1_000;
const MAX_DETAIL_CHARS: usize = 700;

const PATH_KEYS: &[&str] = &[
    "path",
    "file",
    "file_path",
    "filepath",
    "target_file",
    "notebook_path",
    "destination",
    "source",
];
const COMMAND_KEYS: &[&str] = &["command", "cmd", "script"];

#[allow(clippy::too_many_arguments)]
pub fn capture_turn(
    turn_key: String,
    conversation_id: Option<i32>,
    session_id: Option<String>,
    agent_type: &AgentType,
    working_dir: Option<&Path>,
    stop_reason: &str,
    started_at: DateTime<Utc>,
    completed_at: DateTime<Utc>,
    pending_user_message: Option<&PendingUserMessage>,
    assistant_summary: Option<&str>,
    tool_calls: &BTreeMap<String, ToolCallState>,
) -> ProjectTurnCapture {
    let user_request = pending_user_message
        .map(user_message_text)
        .map(|text| truncate_chars(text.trim(), MAX_USER_REQUEST_CHARS))
        .unwrap_or_default();
    let assistant_summary = assistant_summary
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .map(|text| truncate_chars(text, MAX_ASSISTANT_SUMMARY_CHARS));

    let mut evidence = Vec::new();
    for call in tool_calls.values() {
        collect_call_evidence(call, working_dir, &mut evidence);
    }
    if !matches!(stop_reason, "end_turn" | "max_tokens" | "max_turn_requests") {
        evidence.push(project_failure(
            "turn",
            "turn",
            "回合未正常结束",
            stop_reason,
            None,
        ));
    }

    ProjectTurnCapture {
        turn_key,
        conversation_id,
        session_id,
        agent_type: agent_type.to_string(),
        working_dir: working_dir.map(|path| path.to_string_lossy().into_owned()),
        user_request,
        assistant_summary,
        stop_reason: stop_reason.to_string(),
        started_at,
        completed_at,
        evidence,
    }
}

fn collect_call_evidence(
    call: &ToolCallState,
    working_dir: Option<&Path>,
    evidence: &mut Vec<ProjectTurnEvidence>,
) {
    let tool = tool_kind(&call.kind);
    let status = tool_status(&call.status);
    let title = truncate_chars(&one_line(&call.label), 180);

    if matches!(
        call.kind,
        ToolKind::Edit | ToolKind::Delete | ToolKind::Move
    ) && call.status == ToolCallStatus::Completed
    {
        for path in call_paths(call, working_dir)
            .into_iter()
            .take(MAX_EVIDENCE_PATHS)
        {
            evidence.push(ProjectTurnEvidence {
                kind: "file_change".to_string(),
                tool_call_id: call.id.clone(),
                tool: tool.to_string(),
                title: title.clone(),
                path: Some(path.to_string_lossy().into_owned()),
                command: None,
                status: status.to_string(),
                exit_code: None,
                detail: None,
            });
        }
    }

    if call.kind == ToolKind::Execute {
        let command = truncate_chars(&command_text(call), MAX_COMMAND_CHARS);
        let exit_code = parse_exit_code(call);
        evidence.push(ProjectTurnEvidence {
            kind: "command".to_string(),
            tool_call_id: call.id.clone(),
            tool: tool.to_string(),
            title: title.clone(),
            path: None,
            command: Some(command),
            status: status.to_string(),
            exit_code,
            detail: call_detail(call).map(|text| truncate_chars(&text, MAX_DETAIL_CHARS)),
        });
    }

    if call.status == ToolCallStatus::Failed {
        evidence.push(project_failure(
            &call.id,
            tool,
            &title,
            "failed",
            call_detail(call).map(|text| truncate_chars(&text, MAX_DETAIL_CHARS)),
        ));
    }
}

fn project_failure(
    tool_call_id: &str,
    tool: &str,
    title: &str,
    status: &str,
    detail: Option<String>,
) -> ProjectTurnEvidence {
    ProjectTurnEvidence {
        kind: "failure".to_string(),
        tool_call_id: tool_call_id.to_string(),
        tool: tool.to_string(),
        title: title.to_string(),
        path: None,
        command: None,
        status: status.to_string(),
        exit_code: None,
        detail,
    }
}

fn tool_kind(kind: &ToolKind) -> &'static str {
    match kind {
        ToolKind::Read => "read",
        ToolKind::Edit => "edit",
        ToolKind::Delete => "delete",
        ToolKind::Move => "move",
        ToolKind::Search => "search",
        ToolKind::Execute => "execute",
        ToolKind::Think => "think",
        ToolKind::Fetch => "fetch",
        ToolKind::Other => "other",
    }
}

fn tool_status(status: &ToolCallStatus) -> &'static str {
    match status {
        ToolCallStatus::Pending => "pending",
        ToolCallStatus::InProgress => "in_progress",
        ToolCallStatus::Completed => "completed",
        ToolCallStatus::Failed => "failed",
    }
}

fn user_message_text(message: &PendingUserMessage) -> String {
    message
        .blocks
        .iter()
        .filter_map(|block| match block {
            crate::acp::UserMessageBlock::Text { text } => Some(text.as_str()),
            crate::acp::UserMessageBlock::Image { .. } => None,
        })
        .collect::<Vec<_>>()
        .join("\n")
}

fn command_text(call: &ToolCallState) -> String {
    if let Some(input) = call.input.as_ref() {
        if let Some(object) = input.as_object() {
            for key in COMMAND_KEYS {
                if let Some(value) = object.get(*key) {
                    return match value {
                        serde_json::Value::String(text) => text.clone(),
                        serde_json::Value::Array(items) => items
                            .iter()
                            .filter_map(serde_json::Value::as_str)
                            .collect::<Vec<_>>()
                            .join(" "),
                        _ => value.to_string(),
                    };
                }
            }
        }
    }
    call.label.clone()
}

fn call_detail(call: &ToolCallState) -> Option<String> {
    if let Some(content) = call
        .content
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return Some(content.to_string());
    }
    call.output.as_ref().map(|output| match output {
        ToolCallOutput::Text { content } => content.clone(),
        ToolCallOutput::Error { message } => message.clone(),
        ToolCallOutput::Json { value } => value.to_string(),
    })
}

fn parse_exit_code(call: &ToolCallState) -> Option<i32> {
    if let Some(ToolCallOutput::Json { value }) = call.output.as_ref() {
        if let Some(code) = json_exit_code(value) {
            return Some(code);
        }
    }
    if let Some(code) = call.content.as_deref().and_then(parse_exit_code_text) {
        return Some(code);
    }
    call.output.as_ref().and_then(|output| match output {
        ToolCallOutput::Text { content } => parse_exit_code_text(content),
        ToolCallOutput::Error { message } => parse_exit_code_text(message),
        ToolCallOutput::Json { value } => parse_exit_code_text(&value.to_string()),
    })
}

fn json_exit_code(value: &serde_json::Value) -> Option<i32> {
    let obj = value.as_object()?;
    for key in ["exit_code", "exitCode", "code"] {
        if let Some(code) = obj.get(key).and_then(|v| v.as_i64()) {
            return i32::try_from(code).ok();
        }
    }
    for nested_key in ["metadata", "result"] {
        if let Some(nested) = obj.get(nested_key) {
            if let Some(code) = json_exit_code(nested) {
                return Some(code);
            }
        }
    }
    None
}

fn parse_exit_code_text(text: &str) -> Option<i32> {
    let lower = text.to_ascii_lowercase();
    let markers = ["exit code:", "exit_code:", "exited with code "];
    let best = markers
        .into_iter()
        .filter_map(|marker| lower.rfind(marker).map(|pos| pos + marker.len()))
        .max()?;
    let tail = text[best..].trim_start();
    let (sign, rest) = if let Some(after_minus) = tail.strip_prefix('-') {
        ("-", after_minus)
    } else {
        ("", tail)
    };
    let digits: String = rest
        .chars()
        .take_while(|character| character.is_ascii_digit())
        .collect();
    if digits.is_empty() {
        return None;
    }
    format!("{sign}{digits}").parse().ok()
}

fn call_paths(call: &ToolCallState, working_dir: Option<&Path>) -> BTreeSet<PathBuf> {
    let mut out = BTreeSet::new();
    if let Some(locations) = call.locations.as_ref() {
        collect_location_paths(locations, working_dir, &mut out);
    }
    if let Some(input) = call.input.as_ref() {
        collect_input_paths(input, working_dir, &mut out);
    }
    if call.input.is_none() && !call.raw_input_chunks.is_empty() {
        parse_patch_paths(&call.raw_input_chunks.concat(), working_dir, &mut out);
    }
    out
}

fn collect_location_paths(
    value: &serde_json::Value,
    working_dir: Option<&Path>,
    out: &mut BTreeSet<PathBuf>,
) {
    match value {
        serde_json::Value::Array(items) => {
            for item in items {
                collect_location_paths(item, working_dir, out);
            }
        }
        serde_json::Value::Object(object) => {
            for (key, value) in object {
                let lower = key.to_ascii_lowercase();
                if PATH_KEYS.contains(&lower.as_str()) {
                    collect_path_value(value, working_dir, out);
                }
            }
        }
        serde_json::Value::String(path) => push_path(path, working_dir, out),
        _ => {}
    }
}

fn collect_input_paths(
    value: &serde_json::Value,
    working_dir: Option<&Path>,
    out: &mut BTreeSet<PathBuf>,
) {
    match value {
        serde_json::Value::Object(object) => {
            for (key, child) in object {
                let lower = key.to_ascii_lowercase();
                if PATH_KEYS.contains(&lower.as_str()) {
                    collect_path_value(child, working_dir, out);
                } else if !COMMAND_KEYS.contains(&lower.as_str()) {
                    collect_input_paths(child, working_dir, out);
                }
            }
        }
        serde_json::Value::Array(items) => {
            for item in items {
                collect_input_paths(item, working_dir, out);
            }
        }
        serde_json::Value::String(text) => parse_patch_paths(text, working_dir, out),
        _ => {}
    }
}

fn collect_path_value(
    value: &serde_json::Value,
    working_dir: Option<&Path>,
    out: &mut BTreeSet<PathBuf>,
) {
    match value {
        serde_json::Value::String(path) => push_path(path, working_dir, out),
        serde_json::Value::Array(items) => {
            for item in items {
                collect_path_value(item, working_dir, out);
            }
        }
        serde_json::Value::Object(object) => {
            for key in PATH_KEYS {
                if let Some(child) = object.get(*key) {
                    collect_path_value(child, working_dir, out);
                }
            }
        }
        _ => {}
    }
}

fn parse_patch_paths(text: &str, working_dir: Option<&Path>, out: &mut BTreeSet<PathBuf>) {
    for line in text.lines() {
        let line = line.trim();
        for prefix in [
            "*** Update File:",
            "*** Add File:",
            "*** Delete File:",
            "*** Move to:",
        ] {
            if let Some(path) = line.strip_prefix(prefix) {
                push_path(path, working_dir, out);
            }
        }
        for prefix in ["+++ ", "--- "] {
            if let Some(path) = line.strip_prefix(prefix) {
                let path = path.trim();
                if path != "/dev/null" {
                    push_path(
                        path.strip_prefix("a/")
                            .or_else(|| path.strip_prefix("b/"))
                            .unwrap_or(path),
                        working_dir,
                        out,
                    );
                }
            }
        }
    }
}

fn push_path(raw: &str, working_dir: Option<&Path>, out: &mut BTreeSet<PathBuf>) {
    let raw = raw.trim().trim_matches('"').trim_matches('\'');
    if raw.is_empty() || raw.contains('\n') {
        return;
    }
    let stripped = if let Some(rest) = raw
        .strip_prefix("\\\\?\\UNC\\")
        .or_else(|| raw.strip_prefix("//?/UNC/"))
    {
        format!("\\\\{rest}")
    } else if let Some(rest) = raw
        .strip_prefix("\\\\?\\")
        .or_else(|| raw.strip_prefix("//?/"))
    {
        rest.to_string()
    } else {
        raw.to_string()
    };
    let raw = stripped.replace('/', std::path::MAIN_SEPARATOR_STR);
    let raw = normalize_windows_drive_path(&raw);
    let path = Path::new(&raw);
    let absolute = if path.is_absolute() || is_windows_drive_path(&raw) {
        path.to_path_buf()
    } else if let Some(base) = working_dir {
        base.join(path)
    } else {
        path.to_path_buf()
    };
    out.insert(absolute);
}

fn is_windows_drive_path(path: &str) -> bool {
    let bytes = path.as_bytes();
    bytes.len() >= 3
        && bytes[0].is_ascii_alphabetic()
        && bytes[1] == b':'
        && matches!(bytes[2], b'\\' | b'/')
}

// Some ACP agents report the same path as `D:\repo\file` in one tool field
// and `/D:/repo/file` or `D:\D:\repo\file` in another. Treat all spellings
// as one absolute Windows path instead of joining it onto the working dir.
fn normalize_windows_drive_path(raw: &str) -> String {
    let mut current = raw.to_string();
    let trimmed = current.trim_start_matches(['\\', '/']);
    if trimmed.len() != current.len() && is_windows_drive_path(trimmed) {
        current = trimmed.to_string();
    }
    if is_windows_drive_path(&current) {
        current = current.replace('/', "\\");
    }
    loop {
        let bytes = current.as_bytes();
        if bytes.len() >= 6
            && bytes[0].is_ascii_alphabetic()
            && bytes[1] == b':'
            && bytes[2] == b'\\'
        {
            let rest = &current[3..];
            let rest_bytes = rest.as_bytes();
            if rest_bytes.len() >= 3
                && rest_bytes[0].eq_ignore_ascii_case(&bytes[0])
                && rest_bytes[1] == b':'
                && rest_bytes[2] == b'\\'
            {
                current = rest.to_string();
                continue;
            }
        }
        return current;
    }
}

fn one_line(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn truncate_chars(text: &str, max: usize) -> String {
    if text.chars().count() <= max {
        return text.to_string();
    }
    let mut out: String = text.chars().take(max.saturating_sub(1)).collect();
    out.push('…');
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn call(kind: ToolKind, status: ToolCallStatus) -> ToolCallState {
        ToolCallState {
            id: "tc-1".into(),
            kind,
            label: "tool".into(),
            status,
            input: None,
            output: None,
            content: None,
            locations: None,
            meta: None,
            images: Vec::new(),
            raw_input_chunks: Vec::new(),
        }
    }

    #[test]
    fn completed_edit_records_patch_file_as_verified_change() {
        let mut edit = call(ToolKind::Edit, ToolCallStatus::Completed);
        edit.input = Some(serde_json::json!({
            "input": "*** Begin Patch\n*** Update File: src/lib.rs\n@@\n*** End Patch"
        }));
        let root = std::env::temp_dir().join("yuorbit-project-capture-test");
        let expected = root.join("src").join("lib.rs");
        let mut evidence = Vec::new();
        collect_call_evidence(&edit, Some(&root), &mut evidence);
        assert_eq!(evidence.len(), 1);
        assert_eq!(evidence[0].kind, "file_change");
        assert_eq!(
            evidence[0].path.as_deref(),
            Some(expected.to_string_lossy().as_ref())
        );
    }

    #[test]
    fn execute_records_command_and_exit_code_but_not_a_file_change() {
        let mut command = call(ToolKind::Execute, ToolCallStatus::Completed);
        command.input = Some(serde_json::json!({"command": "cargo test"}));
        command.content = Some("[terminal exited: exit code: 7]".into());
        let mut evidence = Vec::new();
        collect_call_evidence(&command, None, &mut evidence);
        assert_eq!(evidence.len(), 1);
        assert_eq!(evidence[0].kind, "command");
        assert_eq!(evidence[0].exit_code, Some(7));
    }

    #[test]
    fn parses_negative_case_insensitive_and_json_exit_codes() {
        assert_eq!(parse_exit_code_text("Process Exited With Code 2"), Some(2));
        assert_eq!(parse_exit_code_text("EXIT_CODE: -1"), Some(-1));

        let mut json_cmd = call(ToolKind::Execute, ToolCallStatus::Completed);
        json_cmd.input = Some(serde_json::json!({"command": "npm run lint"}));
        json_cmd.output = Some(ToolCallOutput::Json {
            value: serde_json::json!({"metadata": {"exitCode": 127}}),
        });
        let mut evidence = Vec::new();
        collect_call_evidence(&json_cmd, None, &mut evidence);
        assert_eq!(evidence[0].exit_code, Some(127));
    }

    #[test]
    fn strips_windows_verbatim_prefix_in_captured_paths() {
        let mut out = BTreeSet::new();
        push_path(r"\\?\D:\Codex\codeg\src\lib.rs", None, &mut out);
        assert_eq!(
            out.into_iter().next().unwrap(),
            PathBuf::from(r"D:\Codex\codeg\src\lib.rs")
        );
    }

    #[test]
    fn repeated_windows_drive_prefix_collapses_to_one_file_change() {
        let mut edit = call(ToolKind::Edit, ToolCallStatus::Completed);
        edit.locations = Some(serde_json::json!([
            {"path": r"D:\Codex\yuorbit-e2e\接力记录.txt"}
        ]));
        edit.input = Some(serde_json::json!({
            "Path": r"D:\D:\Codex\yuorbit-e2e\接力记录.txt"
        }));
        let mut evidence = Vec::new();
        collect_call_evidence(&edit, None, &mut evidence);
        assert_eq!(evidence.len(), 1);
        assert_eq!(
            evidence[0].path.as_deref(),
            Some(r"D:\Codex\yuorbit-e2e\接力记录.txt")
        );
        assert_eq!(normalize_windows_drive_path(r"D:\E:\other"), r"D:\E:\other");
    }

    #[test]
    fn leading_slash_drive_location_and_plain_drive_input_record_one_change() {
        let mut edit = call(ToolKind::Edit, ToolCallStatus::Completed);
        edit.locations = Some(serde_json::json!([
            {"path": "/D:/Codex/yuorbit-e2e/接力记录.txt"}
        ]));
        edit.input = Some(serde_json::json!({
            "Path": r"D:\Codex\yuorbit-e2e\接力记录.txt"
        }));
        let root = Path::new(r"D:\Codex\yuorbit-e2e");
        let mut evidence = Vec::new();
        collect_call_evidence(&edit, Some(root), &mut evidence);
        assert_eq!(evidence.len(), 1);
        assert_eq!(
            evidence[0].path.as_deref(),
            Some(r"D:\Codex\yuorbit-e2e\接力记录.txt")
        );
        assert_eq!(
            normalize_windows_drive_path(r"\\server\share\file.txt"),
            r"\\server\share\file.txt"
        );
    }
}
