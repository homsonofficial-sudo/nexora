# NEXORA — Entity Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    PROFILES ||--o{ WORKSPACES : owns
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : has
    PROFILES ||--o{ WORKSPACE_MEMBERS : joins
    WORKSPACES ||--o{ INVITATIONS : issues
    PROFILES ||--o{ INVITATIONS : "invited by"
    WORKSPACES ||--o{ PROJECTS : contains
    PROJECTS ||--o{ TASKS : contains
    WORKSPACE_MEMBERS ||--o{ TASKS : "assigned to"
    TASKS ||--o{ TASK_COMMENTS : has
    PROFILES ||--o{ TASK_COMMENTS : writes
    PROFILES ||--o{ NOTIFICATIONS : receives
    WORKSPACES ||--o{ NOTIFICATIONS : scopes
    WORKSPACES ||--o{ ACTIVITY_LOGS : records
    PROFILES ||--o{ ACTIVITY_LOGS : acts

    PROFILES {
        uuid id PK "= auth.users.id"
        text email UK
        text full_name
        text avatar_url
        text timezone
        text theme "light|dark|system"
    }
    WORKSPACES {
        uuid id PK
        text name
        text slug UK
        uuid owner_id FK
        timestamptz created_at
    }
    WORKSPACE_MEMBERS {
        uuid workspace_id PK,FK
        uuid user_id PK,FK
        workspace_role role "owner|admin|member|viewer"
        timestamptz joined_at
    }
    INVITATIONS {
        uuid id PK
        uuid workspace_id FK
        text email
        workspace_role role
        text token_hash UK "sha256, never raw token"
        invitation_status status
        timestamptz expires_at
    }
    PROJECTS {
        uuid id PK
        uuid workspace_id FK
        text name
        project_status status
        uuid lead_id FK
        date due_date
    }
    TASKS {
        uuid id PK
        uuid project_id FK
        uuid workspace_id FK "composite FK with project_id"
        text title
        task_status status
        task_priority priority
        uuid assignee_id FK "must be a workspace member"
        numeric position "kanban ordering"
        timestamptz due_at
        timestamptz completed_at
    }
    TASK_COMMENTS {
        uuid id PK
        uuid task_id FK
        uuid workspace_id FK
        uuid author_id FK
        text body
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid workspace_id FK
        text type
        boolean is_read
    }
    ACTIVITY_LOGS {
        uuid id PK
        uuid workspace_id FK
        uuid actor_id FK "set null on user delete"
        text action
        text entity_type
        uuid entity_id
        jsonb metadata
    }
```
