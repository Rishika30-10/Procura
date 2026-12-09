/* =====================================================================
   ENTERPRISE PROCUREMENT SYSTEM  -  FULL SETUP, MILESTONES 1 TO 3
   One script: drops and recreates the database, then creates the schema,
   reference data, users, approval rules, suppliers and all M3 reporting
   views and functions, and ends with a health check.
   HOW TO RUN: open in SSMS, click in the editor so NOTHING is highlighted,
   press F5. Run 04_sample_data_optional.sql afterwards if you want demo data.
   WARNING: this deletes the existing EnterpriseProcurement database.
   ===================================================================== */


/* #####################################################################
   PART: 00_drop_and_create_database.sql
   ##################################################################### */
GO
/* =====================================================================
   00_drop_and_create_database.sql
   WARNING: permanently deletes the database EnterpriseProcurement and
   everything in it, then creates a new empty one.
   ===================================================================== */

USE master;
GO

IF DB_ID(N'EnterpriseProcurement') IS NOT NULL
BEGIN
    ALTER DATABASE EnterpriseProcurement SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE EnterpriseProcurement;
END
GO

CREATE DATABASE EnterpriseProcurement;
GO

PRINT 'Database EnterpriseProcurement created (empty).';
GO


/* #####################################################################
   PART: 01_schema.sql
   ##################################################################### */
GO
/* =====================================================================
   ENTERPRISE PROCUREMENT SYSTEM  -  01_schema.sql
   Target : Microsoft SQL Server (database: EnterpriseProcurement)
   Scope  : Complete schema for Milestones 1, 2 and 3
            (master data, suppliers, approval workflow, purchase orders,
             goods receipts, PO lifecycle history, audit, notifications)
   Run    : Execute the whole script once, in SSMS, on an EMPTY database.
   ===================================================================== */

USE EnterpriseProcurement;
GO

/* =====================================================================
   SECTION 1. SECURITY AND MASTER DATA
   ===================================================================== */

CREATE TABLE dbo.roles (
    role_id      BIGINT IDENTITY(1,1) CONSTRAINT pk_roles PRIMARY KEY,
    role_name    NVARCHAR(50)  NOT NULL CONSTRAINT uq_roles_name UNIQUE,
    description  NVARCHAR(200) NULL,
    created_at   DATETIME2 NOT NULL CONSTRAINT df_roles_created DEFAULT SYSDATETIME(),
    updated_at   DATETIME2 NULL
);
GO

CREATE TABLE dbo.departments (
    department_id BIGINT IDENTITY(1,1) CONSTRAINT pk_departments PRIMARY KEY,
    name          NVARCHAR(100) NOT NULL CONSTRAINT uq_departments_name UNIQUE,
    head_user_id  BIGINT NULL,                       -- FK added after users exists
    budget_limit  DECIMAL(15,2) NULL,
    is_active     BIT NOT NULL CONSTRAINT df_departments_active DEFAULT 1,
    created_at    DATETIME2 NOT NULL CONSTRAINT df_departments_created DEFAULT SYSDATETIME(),
    updated_at    DATETIME2 NULL
);
GO

CREATE TABLE dbo.users (
    user_id        BIGINT IDENTITY(1,1) CONSTRAINT pk_users PRIMARY KEY,
    name           NVARCHAR(100) NOT NULL,
    email          NVARCHAR(150) NOT NULL CONSTRAINT uq_users_email UNIQUE,
    password_hash  NVARCHAR(100) NOT NULL,
    department_id  BIGINT NULL,
    manager_id     BIGINT NULL,
    status         NVARCHAR(20) NOT NULL CONSTRAINT df_users_status DEFAULT 'ACTIVE',
    created_at     DATETIME2 NOT NULL CONSTRAINT df_users_created DEFAULT SYSDATETIME(),
    updated_at     DATETIME2 NULL,
    CONSTRAINT ck_users_status CHECK (status IN ('ACTIVE','INACTIVE')),
    CONSTRAINT fk_users_department FOREIGN KEY (department_id) REFERENCES dbo.departments(department_id),
    CONSTRAINT fk_users_manager    FOREIGN KEY (manager_id)    REFERENCES dbo.users(user_id)
);
GO

ALTER TABLE dbo.departments
    ADD CONSTRAINT fk_departments_head FOREIGN KEY (head_user_id) REFERENCES dbo.users(user_id);
GO

CREATE TABLE dbo.user_roles (
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    CONSTRAINT pk_user_roles PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES dbo.roles(role_id) ON DELETE CASCADE
);
GO

CREATE TABLE dbo.categories (
    category_id        BIGINT IDENTITY(1,1) CONSTRAINT pk_categories PRIMARY KEY,
    name               NVARCHAR(100) NOT NULL CONSTRAINT uq_categories_name UNIQUE,
    description        NVARCHAR(300) NULL,
    parent_category_id BIGINT NULL,
    created_at         DATETIME2 NOT NULL CONSTRAINT df_categories_created DEFAULT SYSDATETIME(),
    updated_at         DATETIME2 NULL,
    CONSTRAINT fk_categories_parent FOREIGN KEY (parent_category_id) REFERENCES dbo.categories(category_id)
);
GO

CREATE TABLE dbo.items (
    item_id        BIGINT IDENTITY(1,1) CONSTRAINT pk_items PRIMARY KEY,
    name           NVARCHAR(150) NOT NULL,
    category_id    BIGINT NOT NULL,
    unit           NVARCHAR(30) NOT NULL,
    standard_price DECIMAL(15,2) NOT NULL CONSTRAINT df_items_price DEFAULT 0,
    is_active      BIT NOT NULL CONSTRAINT df_items_active DEFAULT 1,
    created_at     DATETIME2 NOT NULL CONSTRAINT df_items_created DEFAULT SYSDATETIME(),
    updated_at     DATETIME2 NULL,
    CONSTRAINT ck_items_price CHECK (standard_price >= 0),
    CONSTRAINT fk_items_category FOREIGN KEY (category_id) REFERENCES dbo.categories(category_id)
);
GO

/* =====================================================================
   SECTION 2. SUPPLIERS
   ===================================================================== */

CREATE TABLE dbo.suppliers (
    supplier_id    BIGINT IDENTITY(1,1) CONSTRAINT pk_suppliers PRIMARY KEY,
    name           NVARCHAR(150) NOT NULL,
    contact_person NVARCHAR(100) NULL,
    email          NVARCHAR(150) NOT NULL CONSTRAINT uq_suppliers_email UNIQUE,
    phone          NVARCHAR(20)  NULL,
    address        NVARCHAR(300) NULL,
    tax_id         NVARCHAR(20)  NULL,               -- GSTIN or PAN
    status         NVARCHAR(20)  NOT NULL CONSTRAINT df_suppliers_status DEFAULT 'PENDING',
    rating         DECIMAL(3,2)  NULL,
    registered_on  DATETIME2 NOT NULL CONSTRAINT df_suppliers_registered DEFAULT SYSDATETIME(),
    created_at     DATETIME2 NOT NULL CONSTRAINT df_suppliers_created DEFAULT SYSDATETIME(),
    updated_at     DATETIME2 NULL,
    CONSTRAINT ck_suppliers_status CHECK (status IN ('PENDING','ACTIVE','SUSPENDED','BLACKLISTED')),
    CONSTRAINT ck_suppliers_rating CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5))
);
GO

/* Unique tax id only when provided (a plain UNIQUE would allow just one NULL) */
CREATE UNIQUE INDEX ux_suppliers_tax_id ON dbo.suppliers(tax_id) WHERE tax_id IS NOT NULL;
GO

CREATE TABLE dbo.supplier_documents (
    doc_id       BIGINT IDENTITY(1,1) CONSTRAINT pk_supplier_documents PRIMARY KEY,
    supplier_id  BIGINT NOT NULL,
    doc_type     NVARCHAR(50)  NOT NULL,
    file_name    NVARCHAR(200) NOT NULL,
    file_path    NVARCHAR(400) NULL,
    verified     BIT NOT NULL CONSTRAINT df_supplier_docs_verified DEFAULT 0,
    expiry_date  DATE NULL,
    created_at   DATETIME2 NOT NULL CONSTRAINT df_supplier_docs_created DEFAULT SYSDATETIME(),
    updated_at   DATETIME2 NULL,
    CONSTRAINT fk_supplier_docs_supplier FOREIGN KEY (supplier_id)
        REFERENCES dbo.suppliers(supplier_id) ON DELETE CASCADE
);
GO

CREATE TABLE dbo.supplier_categories (
    supplier_id BIGINT NOT NULL,
    category_id BIGINT NOT NULL,
    CONSTRAINT pk_supplier_categories PRIMARY KEY (supplier_id, category_id),
    CONSTRAINT fk_supcat_supplier FOREIGN KEY (supplier_id) REFERENCES dbo.suppliers(supplier_id) ON DELETE CASCADE,
    CONSTRAINT fk_supcat_category FOREIGN KEY (category_id) REFERENCES dbo.categories(category_id)
);
GO

/* supplier_performance.po_id gets its foreign key after purchase_orders exists */
CREATE TABLE dbo.supplier_performance (
    perf_id             BIGINT IDENTITY(1,1) CONSTRAINT pk_supplier_performance PRIMARY KEY,
    supplier_id         BIGINT NOT NULL,
    po_id               BIGINT NULL,
    on_time             BIT NOT NULL,
    delivery_delay_days INT NULL,                    -- Milestone 3: 0 = on time, positive = late
    quality_score       INT NOT NULL,
    compliance_score    INT NOT NULL,
    remarks             NVARCHAR(300) NULL,
    review_date         DATE NOT NULL CONSTRAINT df_supplier_perf_date DEFAULT CAST(SYSDATETIME() AS DATE),
    created_at          DATETIME2 NOT NULL CONSTRAINT df_supplier_perf_created DEFAULT SYSDATETIME(),
    updated_at          DATETIME2 NULL,
    CONSTRAINT ck_perf_quality    CHECK (quality_score BETWEEN 1 AND 5),
    CONSTRAINT ck_perf_compliance CHECK (compliance_score BETWEEN 1 AND 5),
    CONSTRAINT fk_perf_supplier FOREIGN KEY (supplier_id) REFERENCES dbo.suppliers(supplier_id) ON DELETE CASCADE
);
GO

/* =====================================================================
   SECTION 3. APPROVAL CONFIGURATION
   ===================================================================== */

CREATE TABLE dbo.approval_rules (
    rule_id       BIGINT IDENTITY(1,1) CONSTRAINT pk_approval_rules PRIMARY KEY,
    name          NVARCHAR(100) NOT NULL,
    department_id BIGINT NULL,                       -- NULL = applies to all departments
    category_id   BIGINT NULL,                       -- NULL = applies to all categories
    min_amount    DECIMAL(15,2) NOT NULL,
    max_amount    DECIMAL(15,2) NOT NULL,
    is_active     BIT NOT NULL CONSTRAINT df_rules_active DEFAULT 1,
    created_at    DATETIME2 NOT NULL CONSTRAINT df_rules_created DEFAULT SYSDATETIME(),
    updated_at    DATETIME2 NULL,
    CONSTRAINT ck_rules_range CHECK (min_amount >= 0 AND min_amount <= max_amount),
    CONSTRAINT fk_rules_department FOREIGN KEY (department_id) REFERENCES dbo.departments(department_id),
    CONSTRAINT fk_rules_category   FOREIGN KEY (category_id)   REFERENCES dbo.categories(category_id)
);
GO

CREATE TABLE dbo.approval_rule_levels (
    level_id      BIGINT IDENTITY(1,1) CONSTRAINT pk_approval_rule_levels PRIMARY KEY,
    rule_id       BIGINT NOT NULL,
    level_no      INT NOT NULL,
    approver_role NVARCHAR(30) NOT NULL,
    created_at    DATETIME2 NOT NULL CONSTRAINT df_rule_levels_created DEFAULT SYSDATETIME(),
    updated_at    DATETIME2 NULL,
    CONSTRAINT uq_rule_levels UNIQUE (rule_id, level_no),
    CONSTRAINT ck_rule_levels_no   CHECK (level_no >= 1),
    CONSTRAINT ck_rule_levels_role CHECK (approver_role IN ('MANAGER','DEPT_HEAD','FINANCE','ADMIN')),
    CONSTRAINT fk_rule_levels_rule FOREIGN KEY (rule_id) REFERENCES dbo.approval_rules(rule_id) ON DELETE CASCADE
);
GO

/* =====================================================================
   SECTION 4. REQUISITION WORKFLOW
   ===================================================================== */

CREATE TABLE dbo.purchase_requisitions (
    pr_id            BIGINT IDENTITY(1,1) CONSTRAINT pk_purchase_requisitions PRIMARY KEY,
    pr_number        NVARCHAR(30) NOT NULL CONSTRAINT uq_pr_number UNIQUE,
    requester_id     BIGINT NOT NULL,
    department_id    BIGINT NOT NULL,
    title            NVARCHAR(200) NOT NULL,
    justification    NVARCHAR(1000) NULL,
    total_amount     DECIMAL(15,2) NOT NULL CONSTRAINT df_pr_total DEFAULT 0,
    priority         NVARCHAR(10) NOT NULL CONSTRAINT df_pr_priority DEFAULT 'MEDIUM',
    status           NVARCHAR(20) NOT NULL CONSTRAINT df_pr_status DEFAULT 'DRAFT',
    current_level    INT NOT NULL CONSTRAINT df_pr_level DEFAULT 0,
    required_by_date DATE NULL,
    created_at       DATETIME2 NOT NULL CONSTRAINT df_pr_created DEFAULT SYSDATETIME(),
    updated_at       DATETIME2 NULL,
    CONSTRAINT ck_pr_priority CHECK (priority IN ('LOW','MEDIUM','HIGH')),
    CONSTRAINT ck_pr_status CHECK (status IN
        ('DRAFT','IN_APPROVAL','APPROVED','REJECTED','CANCELLED','PO_CREATED')),
    CONSTRAINT fk_pr_requester  FOREIGN KEY (requester_id)  REFERENCES dbo.users(user_id),
    CONSTRAINT fk_pr_department FOREIGN KEY (department_id) REFERENCES dbo.departments(department_id)
);
GO

CREATE TABLE dbo.requisition_items (
    pr_item_id           BIGINT IDENTITY(1,1) CONSTRAINT pk_requisition_items PRIMARY KEY,
    pr_id                BIGINT NOT NULL,
    item_id              BIGINT NULL,                -- NULL = free text item
    description          NVARCHAR(300) NOT NULL,
    quantity             INT NOT NULL,
    estimated_unit_price DECIMAL(15,2) NOT NULL,
    line_total           DECIMAL(15,2) NOT NULL,
    created_at           DATETIME2 NOT NULL CONSTRAINT df_pr_items_created DEFAULT SYSDATETIME(),
    updated_at           DATETIME2 NULL,
    CONSTRAINT ck_pr_items_qty   CHECK (quantity > 0),
    CONSTRAINT ck_pr_items_price CHECK (estimated_unit_price >= 0),
    CONSTRAINT fk_pr_items_pr   FOREIGN KEY (pr_id)   REFERENCES dbo.purchase_requisitions(pr_id) ON DELETE CASCADE,
    CONSTRAINT fk_pr_items_item FOREIGN KEY (item_id) REFERENCES dbo.items(item_id)
);
GO

CREATE TABLE dbo.approval_steps (
    step_id       BIGINT IDENTITY(1,1) CONSTRAINT pk_approval_steps PRIMARY KEY,
    pr_id         BIGINT NOT NULL,
    level_no      INT NOT NULL,
    approver_role NVARCHAR(30) NOT NULL,
    approver_id   BIGINT NOT NULL,
    status        NVARCHAR(20) NOT NULL CONSTRAINT df_steps_status DEFAULT 'WAITING',
    comments      NVARCHAR(500) NULL,
    due_date      DATETIME2 NULL,
    acted_at      DATETIME2 NULL,
    is_overdue    BIT NOT NULL CONSTRAINT df_steps_overdue DEFAULT 0,
    created_at    DATETIME2 NOT NULL CONSTRAINT df_steps_created DEFAULT SYSDATETIME(),
    updated_at    DATETIME2 NULL,
    CONSTRAINT uq_steps_pr_level UNIQUE (pr_id, level_no),
    CONSTRAINT ck_steps_status CHECK (status IN ('WAITING','PENDING','APPROVED','REJECTED','SKIPPED')),
    CONSTRAINT fk_steps_pr       FOREIGN KEY (pr_id)       REFERENCES dbo.purchase_requisitions(pr_id) ON DELETE CASCADE,
    CONSTRAINT fk_steps_approver FOREIGN KEY (approver_id) REFERENCES dbo.users(user_id)
);
GO

/* =====================================================================
   SECTION 5. PURCHASE ORDER MANAGEMENT  (Milestone 3)
   ===================================================================== */

CREATE TABLE dbo.purchase_orders (
    po_id             BIGINT IDENTITY(1,1) CONSTRAINT pk_purchase_orders PRIMARY KEY,
    po_number         NVARCHAR(30) NOT NULL CONSTRAINT uq_po_number UNIQUE,
    pr_id             BIGINT NOT NULL,
    supplier_id       BIGINT NOT NULL,
    created_by        BIGINT NOT NULL,
    order_date        DATE NOT NULL,
    expected_delivery DATE NULL,
    delivery_address  NVARCHAR(300) NULL,
    total_amount      DECIMAL(15,2) NOT NULL,
    payment_terms     NVARCHAR(200) NULL,
    notes             NVARCHAR(500) NULL,
    status            NVARCHAR(30) NOT NULL CONSTRAINT df_po_status DEFAULT 'CREATED',
    sent_at           DATETIME2 NULL,
    acknowledged_at   DATETIME2 NULL,
    closed_at         DATETIME2 NULL,
    cancel_reason     NVARCHAR(300) NULL,
    created_at        DATETIME2 NOT NULL CONSTRAINT df_po_created DEFAULT SYSDATETIME(),
    updated_at        DATETIME2 NULL,
    CONSTRAINT ck_po_status CHECK (status IN ('CREATED','SENT_TO_SUPPLIER','ACKNOWLEDGED',
        'PARTIALLY_RECEIVED','RECEIVED','CLOSED','CANCELLED')),
    CONSTRAINT ck_po_total CHECK (total_amount >= 0),
    CONSTRAINT ck_po_dates CHECK (expected_delivery IS NULL OR expected_delivery >= order_date),
    CONSTRAINT fk_po_pr       FOREIGN KEY (pr_id)       REFERENCES dbo.purchase_requisitions(pr_id),
    CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES dbo.suppliers(supplier_id),
    CONSTRAINT fk_po_user     FOREIGN KEY (created_by)  REFERENCES dbo.users(user_id)
);
GO

/* Only one live (non cancelled) PO per requisition */
CREATE UNIQUE INDEX ux_po_active_per_pr ON dbo.purchase_orders(pr_id) WHERE status <> 'CANCELLED';
GO

CREATE TABLE dbo.po_items (
    po_item_id        BIGINT IDENTITY(1,1) CONSTRAINT pk_po_items PRIMARY KEY,
    po_id             BIGINT NOT NULL,
    pr_item_id        BIGINT NOT NULL,
    quantity_ordered  INT NOT NULL,
    quantity_received INT NOT NULL CONSTRAINT df_po_items_recv DEFAULT 0,
    unit_price        DECIMAL(15,2) NOT NULL,
    line_total        DECIMAL(15,2) NOT NULL,
    created_at        DATETIME2 NOT NULL CONSTRAINT df_po_items_created DEFAULT SYSDATETIME(),
    updated_at        DATETIME2 NULL,
    CONSTRAINT uq_po_items UNIQUE (po_id, pr_item_id),
    CONSTRAINT ck_po_items_qty CHECK (quantity_ordered > 0 AND quantity_received >= 0
                                      AND quantity_received <= quantity_ordered),
    CONSTRAINT ck_po_items_price CHECK (unit_price >= 0),
    CONSTRAINT fk_po_items_po FOREIGN KEY (po_id)      REFERENCES dbo.purchase_orders(po_id) ON DELETE CASCADE,
    CONSTRAINT fk_po_items_pr FOREIGN KEY (pr_item_id) REFERENCES dbo.requisition_items(pr_item_id)
);
GO

CREATE TABLE dbo.goods_receipts (
    receipt_id      BIGINT IDENTITY(1,1) CONSTRAINT pk_goods_receipts PRIMARY KEY,
    receipt_number  NVARCHAR(30) NOT NULL CONSTRAINT uq_gr_number UNIQUE,
    po_id           BIGINT NOT NULL,
    received_by     BIGINT NOT NULL,
    received_date   DATE NOT NULL,
    delivery_note_no NVARCHAR(50) NULL,
    remarks         NVARCHAR(300) NULL,
    created_at      DATETIME2 NOT NULL CONSTRAINT df_gr_created DEFAULT SYSDATETIME(),
    updated_at      DATETIME2 NULL,
    CONSTRAINT fk_gr_po   FOREIGN KEY (po_id)       REFERENCES dbo.purchase_orders(po_id),
    CONSTRAINT fk_gr_user FOREIGN KEY (received_by) REFERENCES dbo.users(user_id)
);
GO

CREATE TABLE dbo.goods_receipt_items (
    id                BIGINT IDENTITY(1,1) CONSTRAINT pk_goods_receipt_items PRIMARY KEY,
    receipt_id        BIGINT NOT NULL,
    po_item_id        BIGINT NOT NULL,
    quantity_received INT NOT NULL,
    created_at        DATETIME2 NOT NULL CONSTRAINT df_gri_created DEFAULT SYSDATETIME(),
    updated_at        DATETIME2 NULL,
    CONSTRAINT ck_gri_qty CHECK (quantity_received > 0),
    CONSTRAINT fk_gri_receipt FOREIGN KEY (receipt_id) REFERENCES dbo.goods_receipts(receipt_id) ON DELETE CASCADE,
    CONSTRAINT fk_gri_po_item FOREIGN KEY (po_item_id) REFERENCES dbo.po_items(po_item_id)
);
GO

/* Lifecycle trail of every PO status change (PO tracking screens) */
CREATE TABLE dbo.po_status_history (
    history_id  BIGINT IDENTITY(1,1) CONSTRAINT pk_po_status_history PRIMARY KEY,
    po_id       BIGINT NOT NULL,
    from_status NVARCHAR(30) NULL,
    to_status   NVARCHAR(30) NOT NULL,
    changed_by  BIGINT NOT NULL,
    remarks     NVARCHAR(300) NULL,
    created_at  DATETIME2 NOT NULL CONSTRAINT df_po_hist_created DEFAULT SYSDATETIME(),
    updated_at  DATETIME2 NULL,
    CONSTRAINT fk_po_hist_po   FOREIGN KEY (po_id)      REFERENCES dbo.purchase_orders(po_id) ON DELETE CASCADE,
    CONSTRAINT fk_po_hist_user FOREIGN KEY (changed_by) REFERENCES dbo.users(user_id)
);
GO

ALTER TABLE dbo.supplier_performance
    ADD CONSTRAINT fk_perf_po FOREIGN KEY (po_id) REFERENCES dbo.purchase_orders(po_id);
GO

/* =====================================================================
   SECTION 6. CROSS-CUTTING TABLES
   ===================================================================== */

CREATE TABLE dbo.audit_logs (
    log_id      BIGINT IDENTITY(1,1) CONSTRAINT pk_audit_logs PRIMARY KEY,
    user_id     BIGINT NULL,
    action      NVARCHAR(50)  NOT NULL,
    entity_name NVARCHAR(100) NOT NULL,
    entity_id   BIGINT NULL,
    old_value   NVARCHAR(MAX) NULL,
    new_value   NVARCHAR(MAX) NULL,
    ip_address  NVARCHAR(45)  NULL,
    created_at  DATETIME2 NOT NULL CONSTRAINT df_audit_created DEFAULT SYSDATETIME(),
    updated_at  DATETIME2 NULL,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id)
);
GO

CREATE TABLE dbo.notifications (
    notification_id BIGINT IDENTITY(1,1) CONSTRAINT pk_notifications PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    message         NVARCHAR(500) NOT NULL,
    entity_name     NVARCHAR(100) NULL,
    entity_id       BIGINT NULL,
    is_read         BIT NOT NULL CONSTRAINT df_notif_read DEFAULT 0,
    created_at      DATETIME2 NOT NULL CONSTRAINT df_notif_created DEFAULT SYSDATETIME(),
    updated_at      DATETIME2 NULL,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id)
);
GO

/* =====================================================================
   SECTION 7. SEQUENCES FOR DOCUMENT NUMBERS
   Java usage:  SELECT NEXT VALUE FOR pr_number_seq
   ===================================================================== */

CREATE SEQUENCE dbo.pr_number_seq AS BIGINT START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE dbo.po_number_seq AS BIGINT START WITH 1 INCREMENT BY 1 NO CYCLE;
CREATE SEQUENCE dbo.gr_number_seq AS BIGINT START WITH 1 INCREMENT BY 1 NO CYCLE;
GO

/* =====================================================================
   SECTION 8. PERFORMANCE INDEXES
   ===================================================================== */

CREATE INDEX ix_users_department      ON dbo.users(department_id);
CREATE INDEX ix_users_manager         ON dbo.users(manager_id);
CREATE INDEX ix_items_category        ON dbo.items(category_id);
CREATE INDEX ix_suppliers_status      ON dbo.suppliers(status);
CREATE INDEX ix_perf_supplier         ON dbo.supplier_performance(supplier_id);
CREATE INDEX ix_pr_requester          ON dbo.purchase_requisitions(requester_id, status);
CREATE INDEX ix_pr_status             ON dbo.purchase_requisitions(status);
CREATE INDEX ix_pr_department         ON dbo.purchase_requisitions(department_id);
CREATE INDEX ix_pr_items_pr           ON dbo.requisition_items(pr_id);
CREATE INDEX ix_pr_items_item         ON dbo.requisition_items(item_id);
CREATE INDEX ix_steps_approver_status ON dbo.approval_steps(approver_id, status);
CREATE INDEX ix_steps_due             ON dbo.approval_steps(status, due_date);
CREATE INDEX ix_rules_lookup          ON dbo.approval_rules(is_active, min_amount, max_amount);
CREATE INDEX ix_po_supplier           ON dbo.purchase_orders(supplier_id);
CREATE INDEX ix_po_status             ON dbo.purchase_orders(status);
CREATE INDEX ix_po_order_date         ON dbo.purchase_orders(order_date);
CREATE INDEX ix_po_items_po           ON dbo.po_items(po_id);
CREATE INDEX ix_po_items_pr_item      ON dbo.po_items(pr_item_id);
CREATE INDEX ix_gr_po                 ON dbo.goods_receipts(po_id);
CREATE INDEX ix_gri_receipt           ON dbo.goods_receipt_items(receipt_id);
CREATE INDEX ix_po_hist_po            ON dbo.po_status_history(po_id);
CREATE INDEX ix_audit_entity          ON dbo.audit_logs(entity_name, entity_id);
CREATE INDEX ix_notifications_user    ON dbo.notifications(user_id, is_read);
GO

/* =====================================================================
   SECTION 9. EXTRA VALIDATION CONSTRAINTS
   (blank-text checks and exact line totals; the server must calculate
    totals with 2 decimals:  line_total = quantity * unit price)
   ===================================================================== */

ALTER TABLE dbo.departments
    ADD CONSTRAINT ck_departments_budget_nonnegative CHECK (budget_limit IS NULL OR budget_limit >= 0);
GO
ALTER TABLE dbo.users
    ADD CONSTRAINT ck_users_name_not_blank CHECK (LEN(LTRIM(RTRIM(name))) > 0);
GO
ALTER TABLE dbo.categories
    ADD CONSTRAINT ck_categories_name_not_blank CHECK (LEN(LTRIM(RTRIM(name))) > 0);
GO
ALTER TABLE dbo.items
    ADD CONSTRAINT ck_items_name_not_blank CHECK (LEN(LTRIM(RTRIM(name))) > 0),
        CONSTRAINT ck_items_unit_not_blank CHECK (LEN(LTRIM(RTRIM(unit))) > 0);
GO
ALTER TABLE dbo.suppliers
    ADD CONSTRAINT ck_suppliers_name_not_blank CHECK (LEN(LTRIM(RTRIM(name))) > 0),
        CONSTRAINT ck_suppliers_email_basic CHECK (LEN(LTRIM(RTRIM(email))) > 3 AND email LIKE '%_@_%._%');
GO
ALTER TABLE dbo.supplier_documents
    ADD CONSTRAINT ck_supplier_docs_type_not_blank CHECK (LEN(LTRIM(RTRIM(doc_type))) > 0),
        CONSTRAINT ck_supplier_docs_filename_not_blank CHECK (LEN(LTRIM(RTRIM(file_name))) > 0);
GO
ALTER TABLE dbo.approval_rules
    ADD CONSTRAINT ck_approval_rules_name_not_blank CHECK (LEN(LTRIM(RTRIM(name))) > 0);
GO
ALTER TABLE dbo.purchase_requisitions
    ADD CONSTRAINT ck_pr_title_not_blank CHECK (LEN(LTRIM(RTRIM(title))) > 0),
        CONSTRAINT ck_pr_current_level_nonnegative CHECK (current_level >= 0),
        CONSTRAINT ck_pr_total_nonnegative CHECK (total_amount >= 0);
GO
ALTER TABLE dbo.requisition_items
    ADD CONSTRAINT ck_pr_items_description_not_blank CHECK (LEN(LTRIM(RTRIM(description))) > 0),
        CONSTRAINT ck_pr_items_line_total_nonnegative CHECK (line_total >= 0),
        CONSTRAINT ck_pr_items_line_total CHECK (line_total = quantity * estimated_unit_price);
GO
ALTER TABLE dbo.approval_steps
    ADD CONSTRAINT ck_steps_level_positive CHECK (level_no >= 1);
GO
ALTER TABLE dbo.po_items
    ADD CONSTRAINT ck_po_items_line_total_nonnegative CHECK (line_total >= 0),
        CONSTRAINT ck_po_items_line_total CHECK (line_total = quantity_ordered * unit_price);
GO
ALTER TABLE dbo.notifications
    ADD CONSTRAINT ck_notifications_message_not_blank CHECK (LEN(LTRIM(RTRIM(message))) > 0);
GO
ALTER TABLE dbo.audit_logs
    ADD CONSTRAINT ck_audit_action_not_blank CHECK (LEN(LTRIM(RTRIM(action))) > 0),
        CONSTRAINT ck_audit_entity_name_not_blank CHECK (LEN(LTRIM(RTRIM(entity_name))) > 0);
GO

PRINT 'Schema created successfully.';
GO


/* #####################################################################
   PART: 02_seed_data.sql
   ##################################################################### */
GO
/* =====================================================================
   02_seed_data.sql  -  reference data needed for the system to run
   Run once, after 01_schema.sql (and 01a_schema_fixes.sql).
   Demo login password for every user:  Password@123   (BCrypt hash below)
   ===================================================================== */

USE EnterpriseProcurement;
GO
SET NOCOUNT ON;

/* ---------- 1. ROLES ---------- */
INSERT INTO dbo.roles (role_name, description) VALUES
 (N'ADMIN',       N'System administrator'),
 (N'EMPLOYEE',    N'Raises purchase requisitions'),
 (N'MANAGER',     N'Level 1 approver'),
 (N'DEPT_HEAD',   N'Department head approver'),
 (N'FINANCE',     N'Finance approver'),
 (N'PROCUREMENT', N'Procurement officer');

/* ---------- 2. DEPARTMENTS ---------- */
INSERT INTO dbo.departments (name, budget_limit) VALUES
 (N'IT',         5000000),
 (N'HR',         1500000),
 (N'Finance',    2000000),
 (N'Operations', 4000000);

/* ---------- 3. USERS (BCrypt hash of Password@123) ---------- */
DECLARE @pwd NVARCHAR(100) = N'$2a$10$yDIbchQfN61NlRk2iDTUiuPjL4vR/JXRUV2.Zpn9qTjV/unBssT5a';

INSERT INTO dbo.users (name, email, password_hash, department_id, status) VALUES
 (N'Isha Head',         N'head.it@proc.com', @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'IT'),         'ACTIVE'),
 (N'Imran Manager',     N'mgr.it@proc.com',  @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'IT'),         'ACTIVE'),
 (N'Ravi Employee',     N'emp1@proc.com',    @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'IT'),         'ACTIVE'),
 (N'Hema Head',         N'head.hr@proc.com', @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'HR'),         'ACTIVE'),
 (N'Harsh Manager',     N'mgr.hr@proc.com',  @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'HR'),         'ACTIVE'),
 (N'Neha Employee',     N'emp2@proc.com',    @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'HR'),         'ACTIVE'),
 (N'Farah Finance',     N'fin@proc.com',     @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'Finance'),    'ACTIVE'),
 (N'Pooja Procurement', N'proc@proc.com',    @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'Operations'), 'ACTIVE'),
 (N'Aman Admin',        N'admin@proc.com',   @pwd, (SELECT department_id FROM dbo.departments WHERE name = N'IT'),         'ACTIVE');

/* Reporting line: employee -> manager -> department head */
DECLARE @mgr TABLE (email NVARCHAR(150), manager_email NVARCHAR(150));
INSERT INTO @mgr VALUES
 (N'emp1@proc.com',   N'mgr.it@proc.com'),
 (N'mgr.it@proc.com', N'head.it@proc.com'),
 (N'emp2@proc.com',   N'mgr.hr@proc.com'),
 (N'mgr.hr@proc.com', N'head.hr@proc.com');

UPDATE u
SET    u.manager_id = m.user_id
FROM   dbo.users u
JOIN   @mgr x ON x.email = u.email
JOIN   dbo.users m ON m.email = x.manager_email;

/* Department heads (used by the DEPT_HEAD approval level) */
UPDATE d
SET    d.head_user_id = u.user_id
FROM   dbo.departments d
JOIN   dbo.users u ON u.email = CASE d.name WHEN N'IT' THEN N'head.it@proc.com'
                                            WHEN N'HR' THEN N'head.hr@proc.com' END;

/* User roles */
INSERT INTO dbo.user_roles (user_id, role_id)
SELECT u.user_id, r.role_id
FROM (VALUES
        (N'admin@proc.com',   N'ADMIN'),
        (N'emp1@proc.com',    N'EMPLOYEE'),
        (N'emp2@proc.com',    N'EMPLOYEE'),
        (N'mgr.it@proc.com',  N'MANAGER'),
        (N'mgr.hr@proc.com',  N'MANAGER'),
        (N'head.it@proc.com', N'DEPT_HEAD'),
        (N'head.hr@proc.com', N'DEPT_HEAD'),
        (N'fin@proc.com',     N'FINANCE'),
        (N'proc@proc.com',    N'PROCUREMENT')
     ) AS v(email, role_name)
JOIN dbo.users u ON u.email = v.email
JOIN dbo.roles r ON r.role_name = v.role_name;

/* ---------- 4. CATEGORIES AND ITEMS ---------- */
INSERT INTO dbo.categories (name, description) VALUES
 (N'IT Hardware',           N'Computers and peripherals'),
 (N'Office Supplies',       N'Stationery and consumables'),
 (N'Furniture',             N'Desks, chairs, storage'),
 (N'Software and Licenses', N'Software subscriptions'),
 (N'Services',              N'Maintenance and consulting');

INSERT INTO dbo.items (name, category_id, unit, standard_price) VALUES
 (N'Laptop 14 inch',        (SELECT category_id FROM dbo.categories WHERE name = N'IT Hardware'),           N'Nos',      65000),
 (N'Monitor 24 inch',       (SELECT category_id FROM dbo.categories WHERE name = N'IT Hardware'),           N'Nos',      12000),
 (N'Keyboard and Mouse',    (SELECT category_id FROM dbo.categories WHERE name = N'IT Hardware'),           N'Set',       1500),
 (N'A4 Paper Ream',         (SELECT category_id FROM dbo.categories WHERE name = N'Office Supplies'),       N'Ream',       320),
 (N'Ball Pen Box',          (SELECT category_id FROM dbo.categories WHERE name = N'Office Supplies'),       N'Box',        150),
 (N'Office Chair',          (SELECT category_id FROM dbo.categories WHERE name = N'Furniture'),             N'Nos',       7500),
 (N'Standing Desk',         (SELECT category_id FROM dbo.categories WHERE name = N'Furniture'),             N'Nos',      22000),
 (N'Antivirus License',     (SELECT category_id FROM dbo.categories WHERE name = N'Software and Licenses'), N'Year',       900),
 (N'AC Annual Maintenance', (SELECT category_id FROM dbo.categories WHERE name = N'Services'),              N'Contract', 45000);

/* ---------- 5. APPROVAL RULES (global amount bands) ---------- */
INSERT INTO dbo.approval_rules (name, department_id, category_id, min_amount, max_amount) VALUES
 (N'Low value',    NULL, NULL, 0.00,      10000.00),
 (N'Medium value', NULL, NULL, 10000.01,  100000.00),
 (N'High value',   NULL, NULL, 100000.01, 9999999999999.99);

INSERT INTO dbo.approval_rule_levels (rule_id, level_no, approver_role) VALUES
 ((SELECT rule_id FROM dbo.approval_rules WHERE name = N'Low value'),    1, N'MANAGER'),
 ((SELECT rule_id FROM dbo.approval_rules WHERE name = N'Medium value'), 1, N'MANAGER'),
 ((SELECT rule_id FROM dbo.approval_rules WHERE name = N'Medium value'), 2, N'DEPT_HEAD'),
 ((SELECT rule_id FROM dbo.approval_rules WHERE name = N'High value'),   1, N'MANAGER'),
 ((SELECT rule_id FROM dbo.approval_rules WHERE name = N'High value'),   2, N'DEPT_HEAD'),
 ((SELECT rule_id FROM dbo.approval_rules WHERE name = N'High value'),   3, N'FINANCE');

/* ---------- 6. SUPPLIERS ---------- */
INSERT INTO dbo.suppliers (name, contact_person, email, phone, address, tax_id, status) VALUES
 (N'TechNova Solutions',     N'Anil Rao',   N'sales@technova.example',      N'9876500001', N'Bengaluru', N'29AAGCB7383J1Z4', 'ACTIVE'),
 (N'PrintPoint Stationers',  N'Meera Shah', N'info@printpoint.example',     N'9876500002', N'Mumbai',    N'27AABCU9603R1ZM', 'ACTIVE'),
 (N'ComfortWorks Furniture', N'Sunil Das',  N'orders@comfortworks.example', N'9876500003', N'Kolkata',   N'19AAACR5055K1Z8', 'PENDING'),
 (N'CloudSoft Licensing',    N'Priya Nair', N'hello@cloudsoft.example',     N'9876500004', N'Chennai',   N'33AAFCT1234E1Z5', 'ACTIVE'),
 (N'GlobalTech Distributors',N'Karan Mehta',N'sales@globaltech.example',    N'9876500005', N'Delhi',     N'06AAACG1234H1Z7', 'ACTIVE');

INSERT INTO dbo.supplier_categories (supplier_id, category_id)
SELECT s.supplier_id, c.category_id
FROM (VALUES
        (N'sales@technova.example',      N'IT Hardware'),
        (N'info@printpoint.example',     N'Office Supplies'),
        (N'orders@comfortworks.example', N'Furniture'),
        (N'hello@cloudsoft.example',     N'Software and Licenses'),
        (N'sales@globaltech.example',    N'IT Hardware')
     ) AS v(email, category_name)
JOIN dbo.suppliers  s ON s.email = v.email
JOIN dbo.categories c ON c.name  = v.category_name;

/* Verified documents for active suppliers; an unverified one for the pending supplier */
INSERT INTO dbo.supplier_documents (supplier_id, doc_type, file_name, file_path, verified, expiry_date)
SELECT s.supplier_id, N'GST Certificate', N'gst_certificate.pdf', N'/uploads/suppliers/gst_' + CAST(s.supplier_id AS NVARCHAR(10)) + N'.pdf',
       CASE WHEN s.status = 'ACTIVE' THEN 1 ELSE 0 END, '2028-03-31'
FROM dbo.suppliers s;
GO

/* ---------- CHECK ---------- */
SELECT 'roles' AS tbl, COUNT(*) AS cnt FROM dbo.roles
UNION ALL SELECT 'departments', COUNT(*) FROM dbo.departments
UNION ALL SELECT 'users', COUNT(*) FROM dbo.users
UNION ALL SELECT 'user_roles', COUNT(*) FROM dbo.user_roles
UNION ALL SELECT 'categories', COUNT(*) FROM dbo.categories
UNION ALL SELECT 'items', COUNT(*) FROM dbo.items
UNION ALL SELECT 'approval_rules', COUNT(*) FROM dbo.approval_rules
UNION ALL SELECT 'approval_rule_levels', COUNT(*) FROM dbo.approval_rule_levels
UNION ALL SELECT 'suppliers', COUNT(*) FROM dbo.suppliers;

/* Who approves whom (every employee/manager must show a manager; IT and HR must show a head) */
SELECT e.name AS employee, m.name AS manager, h.name AS dept_head
FROM dbo.users e
LEFT JOIN dbo.users m        ON m.user_id = e.manager_id
LEFT JOIN dbo.departments d  ON d.department_id = e.department_id
LEFT JOIN dbo.users h        ON h.user_id = d.head_user_id
ORDER BY e.name;
GO


/* #####################################################################
   PART: 03_reporting_objects.sql
   ##################################################################### */
GO
/* =====================================================================
   03_reporting_objects.sql  -  Milestone 3: dashboards and reports
   Views  : fixed dashboards and tracking screens
   Functions (inline table valued): reports that take a date range
   Java usage examples:
     SELECT * FROM dbo.vw_dashboard_summary
     SELECT * FROM dbo.fn_spend_by_department(:dateFrom, :dateTo) ORDER BY total_spend DESC
   Re-runnable: uses CREATE OR ALTER.
   ===================================================================== */

USE EnterpriseProcurement;
GO

/* ---------------------------------------------------------------------
   1. Base view: one row per PO line with supplier, department, category
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_po_line_spend AS
SELECT  po.po_id,
        po.po_number,
        po.status                              AS po_status,
        po.order_date,
        po.supplier_id,
        s.name                                 AS supplier_name,
        pr.pr_id,
        pr.pr_number,
        pr.department_id,
        d.name                                 AS department_name,
        ISNULL(c.category_id, 0)               AS category_id,
        ISNULL(c.name, N'Uncategorized')       AS category_name,
        ri.item_id,
        COALESCE(i.name, ri.description)       AS item_name,
        poi.quantity_ordered,
        poi.quantity_received,
        poi.unit_price,
        poi.line_total,
        poi.quantity_received * poi.unit_price AS received_value
FROM    dbo.po_items poi
JOIN    dbo.purchase_orders po          ON po.po_id = poi.po_id
JOIN    dbo.suppliers s                 ON s.supplier_id = po.supplier_id
JOIN    dbo.requisition_items ri        ON ri.pr_item_id = poi.pr_item_id
JOIN    dbo.purchase_requisitions pr    ON pr.pr_id = po.pr_id
JOIN    dbo.departments d               ON d.department_id = pr.department_id
LEFT JOIN dbo.items i                   ON i.item_id = ri.item_id
LEFT JOIN dbo.categories c              ON c.category_id = i.category_id;
GO

/* ---------------------------------------------------------------------
   2. PO tracking: fulfilment progress and lateness per purchase order
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_po_tracking AS
SELECT  po.po_id,
        po.po_number,
        po.status,
        po.order_date,
        po.expected_delivery,
        po.total_amount,
        pr.pr_id,
        pr.pr_number,
        s.supplier_id,
        s.name                                  AS supplier_name,
        d.department_id,
        d.name                                  AS department_name,
        ISNULL(q.qty_ordered, 0)                AS qty_ordered,
        ISNULL(q.qty_received, 0)               AS qty_received,
        CAST(100.0 * ISNULL(q.qty_received, 0) / NULLIF(q.qty_ordered, 0) AS DECIMAL(5,2)) AS fulfilment_percent,
        r.last_receipt_date,
        CASE WHEN po.expected_delivery < CAST(SYSDATETIME() AS DATE)
              AND po.status IN ('CREATED','SENT_TO_SUPPLIER','ACKNOWLEDGED','PARTIALLY_RECEIVED')
             THEN 1 ELSE 0 END                  AS is_late,
        CASE WHEN po.expected_delivery < CAST(SYSDATETIME() AS DATE)
              AND po.status IN ('CREATED','SENT_TO_SUPPLIER','ACKNOWLEDGED','PARTIALLY_RECEIVED')
             THEN DATEDIFF(DAY, po.expected_delivery, CAST(SYSDATETIME() AS DATE))
             ELSE 0 END                         AS days_late
FROM    dbo.purchase_orders po
JOIN    dbo.purchase_requisitions pr ON pr.pr_id = po.pr_id
JOIN    dbo.suppliers s              ON s.supplier_id = po.supplier_id
JOIN    dbo.departments d            ON d.department_id = pr.department_id
OUTER APPLY (SELECT SUM(quantity_ordered)  AS qty_ordered,
                    SUM(quantity_received) AS qty_received
             FROM dbo.po_items WHERE po_id = po.po_id) q
OUTER APPLY (SELECT MAX(received_date) AS last_receipt_date
             FROM dbo.goods_receipts WHERE po_id = po.po_id) r;
GO

/* ---------------------------------------------------------------------
   3. Status summaries (pie / bar charts)
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_requisition_status_summary AS
SELECT  status,
        COUNT(*)                        AS requisition_count,
        ISNULL(SUM(total_amount), 0)    AS total_amount
FROM    dbo.purchase_requisitions
GROUP BY status;
GO

CREATE OR ALTER VIEW dbo.vw_po_status_summary AS
SELECT  status,
        COUNT(*)                        AS po_count,
        ISNULL(SUM(total_amount), 0)    AS total_amount
FROM    dbo.purchase_orders
GROUP BY status;
GO

/* ---------------------------------------------------------------------
   4. Dashboard summary: a single row of headline numbers
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_dashboard_summary AS
SELECT
  (SELECT COUNT(*) FROM dbo.purchase_requisitions WHERE status = 'DRAFT')        AS draft_requisitions,
  (SELECT COUNT(*) FROM dbo.purchase_requisitions WHERE status = 'IN_APPROVAL')  AS requisitions_in_approval,
  (SELECT COUNT(*) FROM dbo.purchase_requisitions WHERE status = 'APPROVED')     AS approved_awaiting_po,
  (SELECT COUNT(*) FROM dbo.purchase_requisitions WHERE status = 'REJECTED')     AS rejected_requisitions,
  (SELECT COUNT(*) FROM dbo.approval_steps WHERE status = 'PENDING')             AS pending_approvals,
  (SELECT COUNT(*) FROM dbo.approval_steps WHERE status = 'PENDING' AND is_overdue = 1) AS overdue_approvals,
  (SELECT COUNT(*) FROM dbo.purchase_orders
    WHERE status IN ('CREATED','SENT_TO_SUPPLIER','ACKNOWLEDGED','PARTIALLY_RECEIVED')) AS open_pos,
  (SELECT COUNT(*) FROM dbo.vw_po_tracking WHERE is_late = 1)                    AS late_pos,
  (SELECT ISNULL(SUM(total_amount), 0) FROM dbo.purchase_orders
    WHERE status <> 'CANCELLED')                                                 AS total_committed_spend,
  (SELECT ISNULL(SUM(poi.quantity_received * poi.unit_price), 0)
     FROM dbo.po_items poi JOIN dbo.purchase_orders po ON po.po_id = poi.po_id
    WHERE po.status <> 'CANCELLED')                                              AS total_received_value,
  (SELECT COUNT(*) FROM dbo.suppliers WHERE status = 'ACTIVE')                   AS active_suppliers;
GO

/* ---------------------------------------------------------------------
   5. Approval turnaround: hours from submission to final decision
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_approval_turnaround AS
SELECT  pr.pr_id,
        pr.pr_number,
        d.name                       AS department_name,
        pr.total_amount,
        pr.status,
        MIN(st.created_at)           AS submitted_at,
        MAX(st.acted_at)             AS completed_at,
        CAST(DATEDIFF(MINUTE, MIN(st.created_at), MAX(st.acted_at)) / 60.0 AS DECIMAL(10,2)) AS turnaround_hours
FROM    dbo.purchase_requisitions pr
JOIN    dbo.departments d      ON d.department_id = pr.department_id
JOIN    dbo.approval_steps st  ON st.pr_id = pr.pr_id
WHERE   pr.status IN ('APPROVED','REJECTED','PO_CREATED')
GROUP BY pr.pr_id, pr.pr_number, d.name, pr.total_amount, pr.status;
GO

/* ---------------------------------------------------------------------
   6. Supplier scorecard (procurement performance insights)
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_supplier_scorecard AS
SELECT  s.supplier_id,
        s.name                               AS supplier_name,
        s.status,
        s.rating,
        ISNULL(p.po_count, 0)                AS po_count,
        ISNULL(p.total_spend, 0)             AS total_spend,
        ISNULL(f.review_count, 0)            AS review_count,
        f.avg_quality,
        f.avg_compliance,
        f.on_time_percent
FROM    dbo.suppliers s
OUTER APPLY (SELECT COUNT(*) AS po_count, SUM(total_amount) AS total_spend
             FROM dbo.purchase_orders
             WHERE supplier_id = s.supplier_id AND status <> 'CANCELLED') p
OUTER APPLY (SELECT COUNT(*) AS review_count,
                    CAST(AVG(CAST(quality_score AS DECIMAL(5,2)))    AS DECIMAL(4,2)) AS avg_quality,
                    CAST(AVG(CAST(compliance_score AS DECIMAL(5,2))) AS DECIMAL(4,2)) AS avg_compliance,
                    CAST(100.0 * SUM(CASE WHEN on_time = 1 THEN 1 ELSE 0 END)
                               / NULLIF(COUNT(*), 0) AS DECIMAL(5,2))                 AS on_time_percent
             FROM dbo.supplier_performance
             WHERE supplier_id = s.supplier_id) f;
GO

/* ---------------------------------------------------------------------
   7. Cost optimisation: same item bought at different prices
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_price_variance AS
WITH lines AS (
    SELECT  ri.item_id,
            po.supplier_id,
            poi.unit_price,
            poi.quantity_ordered,
            MIN(poi.unit_price) OVER (PARTITION BY ri.item_id) AS best_price
    FROM    dbo.po_items poi
    JOIN    dbo.purchase_orders po   ON po.po_id = poi.po_id
    JOIN    dbo.requisition_items ri ON ri.pr_item_id = poi.pr_item_id
    WHERE   po.status <> 'CANCELLED' AND ri.item_id IS NOT NULL
)
SELECT  i.item_id,
        i.name                                    AS item_name,
        i.standard_price,
        COUNT(DISTINCT l.supplier_id)             AS supplier_count,
        MIN(l.unit_price)                         AS min_price,
        MAX(l.unit_price)                         AS max_price,
        CAST(AVG(l.unit_price) AS DECIMAL(15,2))  AS avg_price,
        SUM(l.quantity_ordered)                   AS total_quantity,
        CAST(CASE WHEN MIN(l.unit_price) > 0
                  THEN (MAX(l.unit_price) - MIN(l.unit_price)) * 100.0 / MIN(l.unit_price)
                  ELSE 0 END AS DECIMAL(7,2))     AS price_spread_percent,
        SUM((l.unit_price - l.best_price) * l.quantity_ordered) AS potential_saving
FROM    lines l
JOIN    dbo.items i ON i.item_id = l.item_id
GROUP BY i.item_id, i.name, i.standard_price;
GO

/* ---------------------------------------------------------------------
   8. Date range reports (inline table valued functions)
   --------------------------------------------------------------------- */
CREATE OR ALTER FUNCTION dbo.fn_spend_by_department (@date_from DATE, @date_to DATE)
RETURNS TABLE
AS RETURN
(
    SELECT  d.department_id,
            d.name                                   AS department_name,
            d.budget_limit,
            COUNT(po.po_id)                          AS po_count,
            ISNULL(SUM(po.total_amount), 0)          AS total_spend,
            CAST(CASE WHEN d.budget_limit > 0
                      THEN ISNULL(SUM(po.total_amount), 0) * 100.0 / d.budget_limit END AS DECIMAL(9,2)) AS budget_used_percent
    FROM    dbo.departments d
    LEFT JOIN dbo.purchase_requisitions pr ON pr.department_id = d.department_id
    LEFT JOIN dbo.purchase_orders po
           ON po.pr_id = pr.pr_id
          AND po.status <> 'CANCELLED'
          AND po.order_date BETWEEN @date_from AND @date_to
    GROUP BY d.department_id, d.name, d.budget_limit
);
GO

CREATE OR ALTER FUNCTION dbo.fn_spend_by_category (@date_from DATE, @date_to DATE)
RETURNS TABLE
AS RETURN
(
    SELECT  category_id,
            category_name,
            COUNT(DISTINCT po_id)  AS po_count,
            SUM(line_total)        AS total_spend
    FROM    dbo.vw_po_line_spend
    WHERE   po_status <> 'CANCELLED'
      AND   order_date BETWEEN @date_from AND @date_to
    GROUP BY category_id, category_name
);
GO

CREATE OR ALTER FUNCTION dbo.fn_spend_by_supplier (@date_from DATE, @date_to DATE)
RETURNS TABLE
AS RETURN
(
    SELECT  s.supplier_id,
            s.name                          AS supplier_name,
            COUNT(po.po_id)                 AS po_count,
            SUM(po.total_amount)            AS total_spend,
            CAST(100.0 * SUM(po.total_amount)
                 / NULLIF(SUM(SUM(po.total_amount)) OVER (), 0) AS DECIMAL(5,2)) AS share_percent
    FROM    dbo.purchase_orders po
    JOIN    dbo.suppliers s ON s.supplier_id = po.supplier_id
    WHERE   po.status <> 'CANCELLED'
      AND   po.order_date BETWEEN @date_from AND @date_to
    GROUP BY s.supplier_id, s.name
);
GO

CREATE OR ALTER FUNCTION dbo.fn_monthly_spend (@date_from DATE, @date_to DATE)
RETURNS TABLE
AS RETURN
(
    SELECT  CONVERT(CHAR(7), po.order_date, 23) AS month_label,
            YEAR(po.order_date)                 AS year_no,
            MONTH(po.order_date)                AS month_no,
            COUNT(*)                            AS po_count,
            SUM(po.total_amount)                AS total_spend
    FROM    dbo.purchase_orders po
    WHERE   po.status <> 'CANCELLED'
      AND   po.order_date BETWEEN @date_from AND @date_to
    GROUP BY CONVERT(CHAR(7), po.order_date, 23), YEAR(po.order_date), MONTH(po.order_date)
);
GO

PRINT 'Reporting views and functions created.';
GO


/* #####################################################################
   PART: 05_verify_database.sql
   ##################################################################### */
GO
/* =====================================================================
   05_verify_database.sql  -  read-only health check
   Run any time. Every row in result set 1 must show status OK.
   ===================================================================== */

USE EnterpriseProcurement;
GO

/* ---- 1. Object counts ---- */
SELECT object_type, expected, actual,
       CASE WHEN expected = actual THEN 'OK' ELSE 'CHECK' END AS status
FROM (
    SELECT 'tables'    AS object_type, 22 AS expected, (SELECT COUNT(*) FROM sys.tables WHERE schema_id = SCHEMA_ID('dbo')) AS actual
    UNION ALL SELECT 'views',     8, (SELECT COUNT(*) FROM sys.views WHERE schema_id = SCHEMA_ID('dbo'))
    UNION ALL SELECT 'functions', 4, (SELECT COUNT(*) FROM sys.objects WHERE type = 'IF' AND schema_id = SCHEMA_ID('dbo'))
    UNION ALL SELECT 'sequences', 3, (SELECT COUNT(*) FROM sys.sequences WHERE schema_id = SCHEMA_ID('dbo'))
    UNION ALL SELECT 'roles',     6, (SELECT COUNT(*) FROM dbo.roles)
    UNION ALL SELECT 'users',     9, (SELECT COUNT(*) FROM dbo.users)
    UNION ALL SELECT 'user_roles',9, (SELECT COUNT(*) FROM dbo.user_roles)
    UNION ALL SELECT 'departments',4, (SELECT COUNT(*) FROM dbo.departments)
    UNION ALL SELECT 'categories',5, (SELECT COUNT(*) FROM dbo.categories)
    UNION ALL SELECT 'items',     9, (SELECT COUNT(*) FROM dbo.items)
    UNION ALL SELECT 'approval_rules', 3, (SELECT COUNT(*) FROM dbo.approval_rules)
    UNION ALL SELECT 'approval_rule_levels', 6, (SELECT COUNT(*) FROM dbo.approval_rule_levels)
    UNION ALL SELECT 'suppliers', 5, (SELECT COUNT(*) FROM dbo.suppliers)
    UNION ALL SELECT 'index ux_po_active_per_pr (1 = present)', 1,
         (SELECT COUNT(*) FROM sys.indexes WHERE name = 'ux_po_active_per_pr')
    UNION ALL SELECT 'index ux_purchase_orders_pr_id (0 = removed)', 0,
         (SELECT COUNT(*) FROM sys.indexes WHERE name = 'ux_purchase_orders_pr_id')
) t;

/* ---- 2. Approval wiring: must return ZERO rows ---- */
SELECT u.email AS problem_user, 'employee or manager has no manager_id' AS problem
FROM dbo.users u
WHERE u.email IN (N'emp1@proc.com', N'emp2@proc.com', N'mgr.it@proc.com', N'mgr.hr@proc.com')
  AND u.manager_id IS NULL
UNION ALL
SELECT d.name, 'department has no head_user_id'
FROM dbo.departments d
WHERE d.name IN (N'IT', N'HR') AND d.head_user_id IS NULL;

/* ---- 3. Every view and function must run without error ---- */
SELECT 'vw_po_line_spend' AS name, COUNT(*) AS rows_returned FROM dbo.vw_po_line_spend
UNION ALL SELECT 'vw_po_tracking',                COUNT(*) FROM dbo.vw_po_tracking
UNION ALL SELECT 'vw_requisition_status_summary', COUNT(*) FROM dbo.vw_requisition_status_summary
UNION ALL SELECT 'vw_po_status_summary',          COUNT(*) FROM dbo.vw_po_status_summary
UNION ALL SELECT 'vw_dashboard_summary',          COUNT(*) FROM dbo.vw_dashboard_summary
UNION ALL SELECT 'vw_approval_turnaround',        COUNT(*) FROM dbo.vw_approval_turnaround
UNION ALL SELECT 'vw_supplier_scorecard',         COUNT(*) FROM dbo.vw_supplier_scorecard
UNION ALL SELECT 'vw_price_variance',             COUNT(*) FROM dbo.vw_price_variance
UNION ALL SELECT 'fn_spend_by_department',        COUNT(*) FROM dbo.fn_spend_by_department('2026-01-01', '2026-12-31')
UNION ALL SELECT 'fn_spend_by_category',          COUNT(*) FROM dbo.fn_spend_by_category('2026-01-01', '2026-12-31')
UNION ALL SELECT 'fn_spend_by_supplier',          COUNT(*) FROM dbo.fn_spend_by_supplier('2026-01-01', '2026-12-31')
UNION ALL SELECT 'fn_monthly_spend',              COUNT(*) FROM dbo.fn_monthly_spend('2026-01-01', '2026-12-31');

/* ---- 4. Transaction data (0 rows = no sample data; 8 / 5 / 3 = sample data loaded) ---- */
SELECT (SELECT COUNT(*) FROM dbo.purchase_requisitions) AS requisitions,
       (SELECT COUNT(*) FROM dbo.purchase_orders)       AS purchase_orders,
       (SELECT COUNT(*) FROM dbo.goods_receipts)        AS goods_receipts;
GO