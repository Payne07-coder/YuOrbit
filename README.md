<h1 align="center">
  <img src="./public/icon.svg" alt="YuOrbit logo" width="64" align="absmiddle" /> YuOrbit
</h1>

<p align="center">
  <a href="https://github.com/Payne07-coder/YuOrbit"><img src="https://img.shields.io/github/stars/Payne07-coder/YuOrbit?style=flat&color=3b82f6" alt="GitHub stars" /></a>
  <a href="https://github.com/Payne07-coder/YuOrbit/releases/latest"><img src="https://img.shields.io/github/v/release/Payne07-coder/YuOrbit?style=flat&color=3b82f6" alt="Latest release" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/Payne07-coder/YuOrbit?style=flat&color=3b82f6" alt="License: Apache-2.0" /></a>
  <img src="https://img.shields.io/badge/Upstream-spacering--net%2Fcodeg-6366f1?style=flat" alt="Based on Codeg" />
</p>

<p align="center">
  <strong>多 AI 协同编码与自动交接工作台（基于 Codeg 二次开发）</strong><br/>
  Multi-agent coding workspace with floating-island UI and host-verified cross-agent project-state handoff, forked from <a href="https://github.com/spacering-net/codeg">spacering-net/codeg</a>.
</p>

<h3 align="center">
  <a href="https://github.com/Payne07-coder/YuOrbit/releases/latest"><ins>下载 Windows 安装包 / Download Release</ins></a> ·
  <a href="https://github.com/spacering-net/codeg"><ins>上游项目 Codeg</ins></a>
</h3>

---

## ✨ YuOrbit 核心特性

YuOrbit 在上游 [Codeg](https://github.com/spacering-net/codeg) 多 Agent 桌面工作台基础上，重点增加了**跨 AI 自动项目状态交接**与**浮岛化视觉体系**：

### 1. 跨 AI 自动项目状态交接（Project-State Handoff）
- **宿主侧事实落库**：每轮 ACP 对话结束后，YuOrbit 宿主端将工具执行元数据写入本地 SQLite（`project_state_turn`），按项目目录聚合历史轮次。
- **严格区分事实与陈述**：自动生成的项目状态卡会清晰拆分为：
  - **已验证的文件改动与已执行命令**（宿主直接观察到的工具完成元数据）
  - **失败与异常记录**（工具报错与非正常结束状态）
  - **最近一次 AI 声称**（显式标记为未验证，防止模型幻觉污染接力上下文）
- **无缝多模型接力**：在同一项目切换不同 Agent（例如 Codex CLI、DeepSeek Harness、Google Antigravity 等）时，自动注入有界项目状态卡，并针对 Windows 路径格式（如重复盘符、根斜杠盘符、UNC 路径）做了规范化去重处理。

### 2. 浮岛化 UI 与动态背景主题
- 全新 **YuOrbit** 图标与品牌标识（桌面端与多端图标资产）。
- 内置三套空间感背景预设：
  - **深空星轨（Star Orbit）**
  - **精密点阵（Precision Grid）**
  - **极光深空（Deep Aurora）**

### 3. 完整继承 Codeg 多 Agent 工程能力
- **统一接入 20+ 编码 Agent**：基于 [Agent Client Protocol (ACP)](https://agentclientprotocol.com)，支持 Claude Code、Codex、Gemini CLI、DeepSeek Harness、Google Antigravity、OpenCode、Cline、Cursor、Kimi Code、TRAE CLI 等，以及任意自定义 ACP Agent。
- **完整工程闭环**：内置文件树、Monaco 编辑器、实时 Diff、Git 与 Worktree 管理、多终端、无限画布、Skills 与 MCP 管理、Browser / Computer Use、个人助手与 CLI（`codeg-cli`）。

---

## 📦 下载与安装

### 方式一：直接下载预编译安装包（推荐）
前往 [Releases](https://github.com/Payne07-coder/YuOrbit/releases/latest) 下载最新的 Windows x64 安装程序：
- `Yuorbit_1.3.0_x64-setup.exe`（NSIS 安装包）

### 方式二：从源码本地构建

前置环境：
- Node.js & `pnpm`
- Rust toolchain（`cargo` / `rustc`）
- Tauri v2 对应平台依赖（Windows 需 MSVC Build Tools 与 WebView2）

```bash
git clone https://github.com/Payne07-coder/YuOrbit.git
cd YuOrbit
pnpm install
```

开发模式启动：
```bash
pnpm tauri dev
```

打包桌面安装包（以 Windows NSIS 为例）：
```bash
pnpm tauri build --bundles nsis
```

运行项目状态交接相关 Rust 单元测试：
```bash
cargo test --manifest-path src-tauri/Cargo.toml -p codeg-acp project_state
```

---

## 🙏 上游项目与致谢

本项目基于 **[spacering-net/codeg](https://github.com/spacering-net/codeg)**（Apache License 2.0）二次开发，在此向上游作者及所有开源贡献者致谢。上游使用和致谢的核心项目同样保留：

- [Codeg](https://github.com/spacering-net/codeg) — 上游多 Agent 编码工作台基座
- [Agent Client Protocol](https://agentclientprotocol.com) — 统一接入各 AI Agent 的底层协议
- [Superpowers](https://github.com/obra/superpowers) — 专家技能体系
- [OfficeCLI](https://github.com/iOfficeAI/OfficeCLI) — Office 文档工作流支持
- [scientific-agent-skills](https://github.com/K-Dense-AI/scientific-agent-skills) — 科研技能包
- [json-render](https://github.com/vercel-labs/json-render) — UI Render 卡片、表格与图表渲染
- [cua-driver](https://github.com/trycua/cua) — Computer Use 驱动支持

---

## 📜 License

本项目遵循 **Apache License 2.0** 开源协议，完整条款与上游版权声明见 [LICENSE](./LICENSE)。
