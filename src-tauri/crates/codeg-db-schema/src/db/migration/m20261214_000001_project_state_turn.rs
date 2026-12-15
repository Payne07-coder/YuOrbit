use sea_orm_migration::prelude::*;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(ProjectStateTurn::Table)
                    .if_not_exists()
                    .col(
                        ColumnDef::new(ProjectStateTurn::Id)
                            .integer()
                            .not_null()
                            .auto_increment()
                            .primary_key(),
                    )
                    .col(ColumnDef::new(ProjectStateTurn::TurnKey).text().not_null())
                    .col(
                        ColumnDef::new(ProjectStateTurn::ProjectKey)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ProjectStateTurn::ProjectPath)
                            .text()
                            .not_null(),
                    )
                    .col(ColumnDef::new(ProjectStateTurn::ConversationId).integer())
                    .col(ColumnDef::new(ProjectStateTurn::SessionId).text())
                    .col(
                        ColumnDef::new(ProjectStateTurn::AgentType)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ProjectStateTurn::UserRequest)
                            .text()
                            .not_null(),
                    )
                    .col(ColumnDef::new(ProjectStateTurn::AssistantSummary).text())
                    .col(
                        ColumnDef::new(ProjectStateTurn::StopReason)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ProjectStateTurn::FilesJson)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ProjectStateTurn::CommandsJson)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ProjectStateTurn::FailuresJson)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ProjectStateTurn::StartedAt)
                            .timestamp_with_time_zone()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ProjectStateTurn::CompletedAt)
                            .timestamp_with_time_zone()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ProjectStateTurn::CreatedAt)
                            .timestamp_with_time_zone()
                            .not_null(),
                    )
                    .to_owned(),
            )
            .await?;

        manager
            .create_index(
                Index::create()
                    .if_not_exists()
                    .name("idx_project_state_turn_key_project")
                    .table(ProjectStateTurn::Table)
                    .col(ProjectStateTurn::TurnKey)
                    .col(ProjectStateTurn::ProjectKey)
                    .unique()
                    .to_owned(),
            )
            .await?;

        manager
            .create_index(
                Index::create()
                    .if_not_exists()
                    .name("idx_project_state_turn_project_completed")
                    .table(ProjectStateTurn::Table)
                    .col(ProjectStateTurn::ProjectKey)
                    .col(ProjectStateTurn::CompletedAt)
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(ProjectStateTurn::Table).to_owned())
            .await
    }
}

#[derive(DeriveIden)]
enum ProjectStateTurn {
    Table,
    Id,
    TurnKey,
    ProjectKey,
    ProjectPath,
    ConversationId,
    SessionId,
    AgentType,
    UserRequest,
    AssistantSummary,
    StopReason,
    FilesJson,
    CommandsJson,
    FailuresJson,
    StartedAt,
    CompletedAt,
    CreatedAt,
}
