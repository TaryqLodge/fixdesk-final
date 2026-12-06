# Fixdesk PostgreSQL schema diagram

Verified against the active development database's `public` schema (`information_schema`) and `backend/migrations/001_initial.sql` through `004_request_deletion_event.sql`. It includes the migration registry created by `backend/manage.py`. Data columns and foreign-key relations are shown; CHECK/UNIQUE details follow the diagram.

```mermaid
erDiagram
  RESIDENCES {
    integer id PK
    varchar name UK
  }
  ROOMS {
    integer id PK
    integer residence_id FK
    varchar label
  }
  USERS {
    integer id PK
    integer residence_id FK
    integer room_id FK "nullable; composite FK with residence_id"
    varchar email UK
    varchar role
    text auth_subject UK "nullable opaque OIDC subject"
  }
  CATEGORIES {
    integer id PK
    varchar name UK
  }
  REQUESTS {
    integer id PK
    integer user_id FK
    integer category_id FK
    varchar title
    varchar description
    varchar status
    timestamptz created_at
    varchar priority
  }
  STATUS_HISTORY {
    integer id PK
    integer request_id FK
    integer changed_by FK
    varchar old_status "nullable"
    varchar new_status
    timestamptz changed_at
  }
  RESIDENCE_CATEGORY_SETTINGS {
    integer residence_id PK, FK
    integer category_id PK, FK
    varchar default_priority
  }
  AUTH_SESSIONS {
    text token_hash PK
    integer user_id FK
    text auth_subject
    text csrf_token
    timestamptz expires_at
  }
  OIDC_FLOWS {
    text state_hash PK
    text nonce
    text verifier
    text redirect_uri
    timestamptz expires_at
  }
  PENDING_IDENTITIES {
    text auth_subject PK
    timestamptz last_seen
  }
  EVENTS {
    bigint id PK
    integer user_id FK
    integer residence_id FK
    varchar name
    integer request_id FK "nullable"
    timestamptz created_at
  }
  SCHEMA_MIGRATIONS {
    text version PK
    timestamptz applied_at
  }

  RESIDENCES ||--o{ ROOMS : contains
  RESIDENCES ||--o{ USERS : assigns
  ROOMS o|--o{ USERS : "optional composite room/residence"
  USERS ||--o{ REQUESTS : submits
  CATEGORIES ||--o{ REQUESTS : classifies
  REQUESTS ||--|{ STATUS_HISTORY : records
  USERS ||--o{ STATUS_HISTORY : changes
  RESIDENCES ||--o{ RESIDENCE_CATEGORY_SETTINGS : configures
  CATEGORIES ||--o{ RESIDENCE_CATEGORY_SETTINGS : defaults
  USERS ||--o{ AUTH_SESSIONS : authenticates
  USERS ||--o{ EVENTS : emits
  RESIDENCES ||--o{ EVENTS : scopes
  REQUESTS o|--o{ EVENTS : correlates
```

`users.role` is limited to `student` / `staff`; students require a room and staff have no room. Request statuses are `Submitted`, `In progress`, or `Resolved`, and priorities are `low`, `normal`, or `high`. Identity subjects are opaque, unique where present, and never matched by email. OIDC flows and pending identities are independent provider-state records, not user profiles. `events.name` includes `request_deleted`; its nullable `request_id` lets prior request events remain after permitted deletion.
