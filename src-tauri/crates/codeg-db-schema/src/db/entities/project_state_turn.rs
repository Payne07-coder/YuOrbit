use sea_orm::entity::prelude::*;

/// One completed YuOrbit turn attributed to one project. The row keeps the
/// user's request, host-observed tool evidence and the agent's final claim in
/// separate columns so an unverified claim can never be rendered as a fact.
#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "project_state_turn")]
pub struct Model {
    #[sea_orm(primary_key)]
    pub id: i32,
    /// Stable for one completed turn; unique with `project_key` so a lifecycle
    /// retry cannot duplicate the same turn.
    #[sea_orm(column_type = "Text")]
    pub turn_key: String,
    /// Normalized project path used for grouping and lookup.
    #[sea_orm(column_type = "Text")]
    pub project_key: String,
    /// Project directory as displayed in the injected state card.
    #[sea_orm(column_type = "Text")]
    pub project_path: String,
    pub conversation_id: Option<i32>,
    #[sea_orm(column_type = "Text", nullable)]
    pub session_id: Option<String>,
    #[sea_orm(column_type = "Text")]
    pub agent_type: String,
    #[sea_orm(column_type = "Text")]
    pub user_request: String,
    #[sea_orm(column_type = "Text", nullable)]
    pub assistant_summary: Option<String>,
    #[sea_orm(column_type = "Text")]
    pub stop_reason: String,
    /// JSON array of `ProjectTurnEvidence` for completed file-editing tools.
    #[sea_orm(column_type = "Text")]
    pub files_json: String,
    /// JSON array of `ProjectTurnEvidence` for executed commands.
    #[sea_orm(column_type = "Text")]
    pub commands_json: String,
    /// JSON array of `ProjectTurnEvidence` for failed tools or abnormal turns.
    #[sea_orm(column_type = "Text")]
    pub failures_json: String,
    pub started_at: DateTimeUtc,
    pub completed_at: DateTimeUtc,
    pub created_at: DateTimeUtc,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
