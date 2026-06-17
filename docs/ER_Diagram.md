# Entity-Relationship (ER) Diagram

This document displays the database structure for the **Real-Time Shop Floor Labour Tracking & Costing System**.

```mermaid
erDiagram
    USERS {
        int id PK
        string username UNIQUE
        string password_hash
        string name
        string role "Admin, Supervisor, Management"
        timestamp created_at
    }

    DEPARTMENTS {
        string id PK "e.g. DEPT-FAB"
        string name
    }

    WORK_CENTERS {
        string id PK "e.g. WC-CNC01"
        string name
        string department_id FK
    }

    LABOUR_CATEGORIES {
        string id PK "e.g. CAT-WELDER"
        string name
        double hourly_rate
    }

    EMPLOYEES {
        string id PK "e.g. EMP-101"
        string name
        string department_id FK
        string labour_category_id FK
        string skill_level "Beginner, Intermediate, Expert"
        string status "Active, Inactive"
    }

    SALES_ORDERS {
        string id PK "e.g. SO-2026-001"
        string customer_name
        string project_description
        double planned_manhours
        double planned_labour_cost
        string start_date
        string target_completion_date
        string status "Not Started, In Progress, On Hold, Completed"
    }

    TRANSACTIONS {
        string id PK
        string sales_order_id FK
        string labour_category_id FK
        int personnel_count
        string start_time
        string stop_time
        double duration_hours
        double manhours
        double labour_cost
        string department_id FK
        string work_center_id FK
        string activity_description
        string remarks
        int supervisor_id FK
        int is_synced "0 = False, 1 = True"
        timestamp created_at
    }

    AUDIT_LOGS {
        int id PK
        int user_id FK
        string action
        string details
        timestamp created_at
    }

    DEPARTMENTS ||--o{ WORK_CENTERS : "has"
    DEPARTMENTS ||--o{ EMPLOYEES : "employs"
    LABOUR_CATEGORIES ||--o{ EMPLOYEES : "categorizes"
    
    SALES_ORDERS ||--o{ TRANSACTIONS : "logs"
    LABOUR_CATEGORIES ||--o{ TRANSACTIONS : "references"
    DEPARTMENTS ||--o{ TRANSACTIONS : "allocates"
    WORK_CENTERS ||--o{ TRANSACTIONS : "allocates"
    USERS ||--o{ TRANSACTIONS : "supervises"
    
    USERS ||--o{ AUDIT_LOGS : "triggers"
```

## Schema Explanations & Constraints

1. **Calculations Aggregation (`transactions`)**:
   - `duration_hours` = `stop_time - start_time` (recorded in hours).
   - `manhours` = `personnel_count * duration_hours`.
   - `labour_cost` = `manhours * labour_categories.hourly_rate` (computed at `stop_time`).
2. **Cardinality Relationships**:
   - One **Department** houses multiple **Work Centers** (`1:N`).
   - One **Sales Order** aggregates multiple **Transactions** (`1:N`).
   - One **User** (Supervisor) creates multiple **Transactions** (`1:N`).
3. **Database Integrity**:
   - Deleting a Sales Order performs a `CASCADE` delete on associated Transactions.
   - Deleting Labour Categories is restricted (`RESTRICT`) if referenced by active employees or logs to prevent orphaned integrity.
