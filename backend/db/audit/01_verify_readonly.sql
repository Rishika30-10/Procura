/* =====================================================================
   ENTERPRISE PROCUREMENT - READ-ONLY AUDIT / VERIFICATION SCRIPT
   File   : db/audit/01_verify_readonly.sql
   Target : SQL Server 2025 (17.x), database EnterpriseProcurement
   Auth   : Windows Authentication (run in SSMS as LAPTOP-1V3LGEPP\rishi
            or whichever Windows account the application will use)

   SAFETY : This script performs NO DDL and NO DML. Every statement is a
            SELECT against system catalogs or application tables.
            It is safe to run on production data.

   HOW TO USE
     1. Open in SSMS, connect with Windows Authentication.
     2. Make sure NOTHING is selected in the editor, then press F5.
     3. Every check is annotated with its EXPECTED result.
        "0 rows" / "PASS" = healthy. Anything else = action item.

   NOTE : Section 0 will fail if the database does not exist or the
          current login cannot open it. That failure is itself the result.
   ===================================================================== */
SET NOCOUNT ON;
GO

/* =====================================================================
   SECTION 0. ENVIRONMENT, CONNECTION AND PERMISSIONS
   ===================================================================== */

/* 0.1 Who am I and can I reach this database?
   EXPECT: has_db_access = 1, login_name = the Windows account you expect.
   If login_name is NULL or has_db_access = 0, the app's JDBC connection
   will fail even after TCP/IP is enabled.                              */
USE master;
GO
SELECT  @@SERVERNAME                                AS server_name,
        CAST(SERVERPROPERTY('ProductVersion') AS NVARCHAR(50))  AS product_version,
        CAST(SERVERPROPERTY('ProductLevel')   AS NVARCHAR(50))  AS product_level,
        CAST(SERVERPROPERTY('Edition')        AS NVARCHAR(120)) AS edition,
        CAST(SERVERPROPERTY('IsIntegratedSecurityOnly') AS INT) AS windows_auth_only,
        SUSER_SNAME()                               AS login_name,
        ORIGINAL_LOGIN()                            AS original_login,
        IS_SRVROLEMEMBER('sysadmin')                AS is_sysadmin,
        HAS_DBACCESS(N'EnterpriseProcurement')      AS has_db_access;
GO

/* 0.2 Does the login actually exist as a server principal?
   EXPECT: exactly 1 row, is_disabled = 0.                             */
SELECT  sp.name, sp.type_desc, sp.is_disabled,
        sp.default_database_name, sp.create_date, sp.modify_date
FROM    sys.server_principals sp
WHERE   sp.name = SUSER_SNAME();
GO

/* 0.3 Database state and dangerous/important options.
   EXPECT: state_desc = ONLINE, user_access_desc = MULTI_USER,
           is_auto_close_on = 0, is_auto_shrink_on = 0.
   Note the collation: if it is case-sensitive, every string comparison
   and unique index in the app becomes case-sensitive.                 */
SELECT  d.name, d.state_desc, d.user_access_desc, d.recovery_model_desc,
        d.compatibility_level, d.collation_name,
        d.is_read_committed_snapshot_on, d.snapshot_isolation_state_desc,
        d.is_auto_close_on, d.is_auto_shrink_on, d.is_read_only,
        SUSER_SNAME(d.owner_sid) AS owner_login, d.create_date
FROM    sys.databases d
WHERE   d.name = N'EnterpriseProcurement';
GO

/* 0.4 Database-level permissions of the current login.
   EXPECT: CONNECT. For the application account also expect SELECT,
           INSERT, UPDATE, DELETE and EXECUTE as appropriate, plus
           UPDATE on the three sequence objects (checked in 10.3).     */
USE EnterpriseProcurement;
GO
SELECT  permission_name, state_desc
FROM    fn_my_permissions(NULL, 'DATABASE')
ORDER BY permission_name;
GO

SELECT  USER_NAME() AS db_user, DATABASE_PRINCIPAL_ID() AS db_principal_id,
        IS_MEMBER('db_owner')      AS is_db_owner,
        IS_MEMBER('db_datareader') AS is_datareader,
        IS_MEMBER('db_datawriter') AS is_datawriter,
        IS_MEMBER('db_ddladmin')   AS is_ddladmin;
GO

/* 0.5 Explicit database permissions granted to the current principal.
   EXPECT: the grants/roles the app relies on.                        */
SELECT  dp.class_desc, dp.permission_name, dp.state_desc,
        ISNULL(OBJECT_NAME(dp.major_id), N'(database)') AS object_name,
        pr.name AS grantee
FROM    sys.database_permissions dp
JOIN    sys.database_principals  pr ON pr.principal_id = dp.grantee_principal_id
WHERE   dp.grantee_principal_id IN (DATABASE_PRINCIPAL_ID(), 0 /*public*/)
ORDER BY dp.class_desc, object_name, dp.permission_name;
GO


/* =====================================================================
   SECTION 1. OBJECT INVENTORY  (expected 22 / 8 / 4 / 3)
   ===================================================================== */

/* 1.1 Counts. EXPECT: every row status = OK.                          */
SELECT  object_type, expected, actual,
        CASE WHEN expected = actual THEN 'OK' ELSE 'CHECK' END AS status
FROM (
    SELECT N'tables'    AS object_type, 22 AS expected,
           (SELECT COUNT(*) FROM sys.tables  WHERE schema_id = SCHEMA_ID('dbo') AND is_ms_shipped = 0) AS actual
    UNION ALL SELECT N'views', 8,
           (SELECT COUNT(*) FROM sys.views   WHERE schema_id = SCHEMA_ID('dbo') AND is_ms_shipped = 0)
    UNION ALL SELECT N'functions (IF)', 4,
           (SELECT COUNT(*) FROM sys.objects WHERE schema_id = SCHEMA_ID('dbo') AND type = 'IF' AND is_ms_shipped = 0)
    UNION ALL SELECT N'sequences', 3,
           (SELECT COUNT(*) FROM sys.sequences WHERE schema_id = SCHEMA_ID('dbo'))
    UNION ALL SELECT N'procedures (expected 0)', 0,
           (SELECT COUNT(*) FROM sys.procedures WHERE schema_id = SCHEMA_ID('dbo') AND is_ms_shipped = 0)
    UNION ALL SELECT N'triggers (expected 0)', 0,
           (SELECT COUNT(*) FROM sys.triggers WHERE is_ms_shipped = 0)
) t;
GO

/* 1.2 Every expected table exists, with its live row count.
   EXPECT: 22 rows, all status = OK. Any EXTRA row means the live schema
   was built by a different script version than the one under review.  */
WITH expected(name) AS (
    SELECT * FROM (VALUES
        (N'roles'), (N'departments'), (N'users'), (N'user_roles'),
        (N'categories'), (N'items'), (N'suppliers'), (N'supplier_documents'),
        (N'supplier_categories'), (N'supplier_performance'),
        (N'approval_rules'), (N'approval_rule_levels'),
        (N'purchase_requisitions'), (N'requisition_items'), (N'approval_steps'),
        (N'purchase_orders'), (N'po_items'),
        (N'goods_receipts'), (N'goods_receipt_items'),
        (N'po_status_history'), (N'audit_logs'), (N'notifications')
    ) v(n)
), rowcounts AS (
    SELECT object_id, SUM(CONVERT(BIGINT, rows)) AS row_count
    FROM   sys.partitions WHERE index_id IN (0,1) GROUP BY object_id
)
SELECT  e.name AS table_name,
        CASE WHEN t.object_id IS NULL THEN 'MISSING' ELSE 'OK' END AS status,
        ISNULL(rc.row_count, 0) AS row_count
FROM    expected e
LEFT JOIN sys.tables t  ON t.name = e.name AND t.schema_id = SCHEMA_ID('dbo')
LEFT JOIN rowcounts  rc ON rc.object_id = t.object_id
UNION ALL
SELECT  t.name, 'EXTRA (not in expected set)', ISNULL(rc.row_count, 0)
FROM    sys.tables t
LEFT JOIN rowcounts rc ON rc.object_id = t.object_id
WHERE   t.schema_id = SCHEMA_ID('dbo')
  AND   t.is_ms_shipped = 0
  AND   t.name NOT IN (SELECT name FROM expected)
ORDER BY status, table_name;
GO

/* 1.3 Any non-dbo user schemas / stray objects.
   EXPECT: 0 rows (or explain why they exist).                        */
SELECT  s.name AS schema_name, o.name AS object_name, o.type_desc
FROM    sys.objects o
JOIN    sys.schemas s ON s.schema_id = o.schema_id
WHERE   s.name <> N'dbo' AND o.is_ms_shipped = 0
ORDER BY s.name, o.name;
GO


/* =====================================================================
   SECTION 2. COLUMN DEFINITIONS
   ===================================================================== */

/* 2.1 Full column inventory. EXPECT: BIGINT identity PKs, NVARCHAR text,
   DECIMAL(15,2) money, DATE dates, DATETIME2 timestamps, BIT booleans.
   Check that every table has created_at and (where expected) updated_at. */
SELECT  OBJECT_SCHEMA_NAME(c.object_id) AS schema_name,
        OBJECT_NAME(c.object_id)        AS table_name,
        c.column_id, c.name AS column_name,
        ty.name AS data_type,
        CASE WHEN ty.name IN (N'nvarchar', N'nchar') AND c.max_length > 0
             THEN c.max_length / 2 ELSE c.max_length END AS max_length_chars,
        c.precision, c.scale,
        c.is_nullable, c.is_identity, c.is_computed,
        dc.name       AS default_name,
        dc.definition AS default_definition
FROM    sys.columns c
JOIN    sys.tables  t  ON t.object_id = c.object_id AND t.schema_id = SCHEMA_ID('dbo')
JOIN    sys.types   ty ON ty.user_type_id = c.user_type_id
LEFT JOIN sys.default_constraints dc
       ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
ORDER BY table_name, c.column_id;
GO

/* 2.2 Identity columns and their seed/increment.
   EXPECT: 22 identity columns (one per table), seed 1, increment 1.   */
SELECT  OBJECT_NAME(ic.object_id) AS table_name, ic.name AS column_name,
        ic.seed_value, ic.increment_value, ic.last_value
FROM    sys.identity_columns ic
WHERE   OBJECT_SCHEMA_NAME(ic.object_id) = N'dbo'
ORDER BY table_name;
GO

/* 2.3 Rowversion / concurrency columns.
   EXPECT: 0 rows in the current design. Any row here would indicate the
   live schema already has optimistic concurrency (better than reviewed). */
SELECT  OBJECT_NAME(c.object_id) AS table_name, c.name AS column_name, ty.name AS data_type
FROM    sys.columns c
JOIN    sys.types ty ON ty.user_type_id = c.user_type_id
WHERE   c.system_type_id = 189 /* timestamp/rowversion */
  AND   OBJECT_SCHEMA_NAME(c.object_id) = N'dbo';
GO


/* =====================================================================
   SECTION 3. CONSTRAINTS
   ===================================================================== */

/* 3.1 Per-table constraint counts (quick shape check).               */
SELECT  OBJECT_NAME(o.object_id) AS table_name,
        SUM(CASE WHEN o.type = 'PK' THEN 1 ELSE 0 END) AS pk_count,
        SUM(CASE WHEN o.type = 'UQ' THEN 1 ELSE 0 END) AS uq_count,
        SUM(CASE WHEN o.type = 'F'  THEN 1 ELSE 0 END) AS fk_count,
        SUM(CASE WHEN o.type = 'C'  THEN 1 ELSE 0 END) AS check_count,
        SUM(CASE WHEN o.type = 'D'  THEN 1 ELSE 0 END) AS default_count
FROM    sys.objects o
WHERE   o.schema_id = SCHEMA_ID('dbo')
  AND   o.type IN ('PK','UQ','F','C','D')
  AND   o.parent_object_id <> 0
GROUP BY o.object_id
ORDER BY table_name;
GO

/* 3.2 Primary keys and unique constraints, with their key columns.
   EXPECT: pk_* on every table; uq_po_items(po_id, pr_item_id);
   uq_steps_pr_level(pr_id, level_no); uq_rule_levels(rule_id, level_no);
   uq_pr_number / uq_po_number / uq_gr_number; uq_users_email.          */
SELECT  kc.name AS constraint_name, OBJECT_NAME(kc.parent_object_id) AS table_name,
        kc.type_desc, kc.is_system_named,
        STRING_AGG(c.name, N', ') WITHIN GROUP (ORDER BY ic.key_ordinal) AS key_columns
FROM    sys.key_constraints kc
JOIN    sys.index_columns ic ON ic.object_id = kc.parent_object_id AND ic.index_id = kc.unique_index_id
JOIN    sys.columns c        ON c.object_id = ic.object_id AND c.column_id = ic.column_id
WHERE   kc.parent_object_id IN (SELECT object_id FROM sys.tables WHERE schema_id = SCHEMA_ID('dbo'))
GROUP BY kc.name, kc.parent_object_id, kc.type_desc, kc.is_system_named
ORDER BY table_name, constraint_name;
GO

/* 3.3 Foreign keys with columns and cascade behaviour.
   EXPECT: the documented FK graph. Note delete_referential_action: only
   user_roles, requisition_items, approval_steps, po_items,
   supplier_documents, supplier_categories, supplier_performance,
   goods_receipt_items and po_status_history cascade.                  */
SELECT  fk.name AS fk_name,
        OBJECT_NAME(fk.parent_object_id)     AS child_table,
        pc.name                              AS child_column,
        OBJECT_NAME(fk.referenced_object_id) AS parent_table,
        rc.name                              AS parent_column,
        fk.delete_referential_action_desc    AS on_delete,
        fk.update_referential_action_desc    AS on_update,
        fk.is_disabled, fk.is_not_trusted
FROM    sys.foreign_keys fk
JOIN    sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
JOIN    sys.columns pc ON pc.object_id = fkc.parent_object_id     AND pc.column_id = fkc.parent_column_id
JOIN    sys.columns rc ON rc.object_id = fkc.referenced_object_id AND rc.column_id = fkc.referenced_column_id
ORDER BY child_table, fk.name, fkc.constraint_column_id;
GO

/* 3.4 Check constraints. EXPECT: every row is_disabled = 0 and
   is_not_trusted = 0. A not-trusted constraint is still enforced for new
   rows but the optimiser cannot rely on it for existing rows.        */
SELECT  OBJECT_NAME(cc.parent_object_id) AS table_name,
        cc.name AS check_name, cc.is_disabled, cc.is_not_trusted,
        cc.is_not_for_replication, cc.definition
FROM    sys.check_constraints cc
WHERE   cc.parent_object_id IN (SELECT object_id FROM sys.tables WHERE schema_id = SCHEMA_ID('dbo'))
ORDER BY table_name, check_name;
GO

/* 3.5 Default constraints that reference a non-deterministic function
   are fine; this lists all defaults so type mismatches are visible.  */
SELECT  OBJECT_NAME(dc.parent_object_id) AS table_name,
        dc.name AS default_name, c.name AS column_name, dc.definition
FROM    sys.default_constraints dc
JOIN    sys.columns c ON c.object_id = dc.parent_object_id AND c.column_id = dc.parent_column_id
WHERE   OBJECT_SCHEMA_NAME(dc.parent_object_id) = N'dbo'
ORDER BY table_name, column_name;
GO

/* 3.6 Untrusted or disabled constraints (must be 0 rows).            */
SELECT  N'CHECK' AS kind, OBJECT_NAME(parent_object_id) AS table_name, name, is_disabled, is_not_trusted
FROM    sys.check_constraints WHERE is_disabled = 1 OR is_not_trusted = 1
UNION ALL
SELECT  N'FOREIGN KEY', OBJECT_NAME(parent_object_id), name, is_disabled, is_not_trusted
FROM    sys.foreign_keys WHERE is_disabled = 1 OR is_not_trusted = 1;
GO


/* =====================================================================
   SECTION 4. INDEXES  (critical section)
   ===================================================================== */

/* 4.1 Every index on every dbo table, with filter and columns.
   EXPECT on purchase_orders:
     ux_po_active_per_pr : UNIQUE, has_filter = 1,
                           filter_definition = ([status]<>'CANCELLED')
   EXPECT: NO ux_purchase_orders_pr_id (that older, unfiltered unique
   index would block a second PO after a cancellation).               */
SELECT  OBJECT_NAME(i.object_id) AS table_name, i.name AS index_name,
        i.type_desc, i.is_unique, i.is_primary_key, i.is_unique_constraint,
        i.has_filter, i.filter_definition, i.fill_factor, i.is_disabled,
        STRING_AGG(CASE WHEN ic.is_included_column = 0
                        THEN c.name + CASE WHEN ic.is_descending_key = 1 THEN N' DESC' ELSE N'' END
                   END, N', ')
            WITHIN GROUP (ORDER BY ic.key_ordinal) AS key_columns,
        STRING_AGG(CASE WHEN ic.is_included_column = 1 THEN c.name END, N', ') AS included_columns
FROM    sys.indexes i
JOIN    sys.tables  t  ON t.object_id = i.object_id AND t.schema_id = SCHEMA_ID('dbo')
LEFT JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
LEFT JOIN sys.columns c        ON c.object_id = ic.object_id AND c.column_id = ic.column_id
WHERE   i.type > 0 AND i.name IS NOT NULL
GROUP BY i.object_id, i.name, i.type_desc, i.is_unique, i.is_primary_key,
         i.is_unique_constraint, i.has_filter, i.filter_definition, i.fill_factor, i.is_disabled
ORDER BY table_name, index_name;
GO

/* 4.2 Verdict on the two decisive indexes.
   EXPECT: filtered = PASS, unfiltered unique absent = PASS.          */
SELECT
    CASE WHEN EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE object_id = OBJECT_ID(N'dbo.purchase_orders')
              AND name = N'ux_po_active_per_pr'
              AND is_unique = 1 AND has_filter = 1
              AND filter_definition LIKE N'%CANCELLED%')
         THEN N'PASS' ELSE N'FAIL - filtered unique index missing or wrong' END AS filtered_active_po_index,
    CASE WHEN EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE object_id = OBJECT_ID(N'dbo.purchase_orders')
              AND name = N'ux_purchase_orders_pr_id')
         THEN N'FAIL - unfiltered unique index on pr_id exists' ELSE N'PASS' END AS unfiltered_pr_unique_absent,
    (SELECT filter_definition FROM sys.indexes
     WHERE object_id = OBJECT_ID(N'dbo.purchase_orders')
       AND name = N'ux_po_active_per_pr') AS actual_filter,
    (SELECT COUNT(*) FROM sys.indexes i
     WHERE i.object_id = OBJECT_ID(N'dbo.purchase_orders') AND i.is_unique = 1) AS unique_index_count_on_po;
GO

/* 4.3 Does any requisition currently have more than one live PO?
   EXPECT: 0 rows (the filtered unique index should make this impossible). */
SELECT  pr_id, COUNT(*) AS active_po_count
FROM    dbo.purchase_orders
WHERE   status <> N'CANCELLED'
GROUP BY pr_id
HAVING  COUNT(*) > 1;
GO

/* 4.4 Redundant index check for po_items(po_id).
   EXPECT: ix_po_items_po duplicates the leading column of uq_po_items
   (po_id, pr_item_id); it is write overhead and can be dropped.      */
SELECT  name, is_unique, is_unique_constraint,
        CASE WHEN EXISTS (
            SELECT 1 FROM sys.index_columns ic
            JOIN   sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
            WHERE  ic.object_id = OBJECT_ID(N'dbo.po_items') AND ic.index_id = i.index_id
              AND  ic.key_ordinal = 1 AND c.name = N'po_id')
        THEN N'leads with po_id' ELSE N'no' END AS leads_with_po_id
FROM    sys.indexes i
WHERE   i.object_id = OBJECT_ID(N'dbo.po_items') AND i.type > 0 AND i.name IS NOT NULL
ORDER BY name;
GO

/* 4.5 Foreign keys whose child column is not the leading column of any
   index. EXPECT: ideally 0 rows. Common acceptable exceptions are tiny
   reference tables, but any high-volume FK here is a scan risk.      */
SELECT  fk.name AS fk_name,
        OBJECT_NAME(fk.parent_object_id) AS child_table,
        c.name AS child_column,
        CASE WHEN EXISTS (
                SELECT 1
                FROM   sys.indexes i
                JOIN   sys.index_columns ic
                       ON ic.object_id = i.object_id AND ic.index_id = i.index_id
                WHERE  i.object_id = fk.parent_object_id
                  AND  ic.key_ordinal = 1
                  AND  ic.column_id = fkc.parent_column_id)
             THEN N'indexed' ELSE N'MISSING' END AS leading_index
FROM    sys.foreign_keys fk
JOIN    sys.foreign_key_columns fkc
        ON fkc.constraint_object_id = fk.object_id AND fkc.constraint_column_id = 1
JOIN    sys.columns c ON c.object_id = fkc.parent_object_id AND c.column_id = fkc.parent_column_id
WHERE   fk.parent_object_id IN (SELECT object_id FROM sys.tables WHERE schema_id = SCHEMA_ID('dbo'))
ORDER BY leading_index DESC, child_table, child_column;
GO

/* 4.6 Duplicate / overlapping index definitions (same leading key).
   EXPECT: no duplicate definitions beyond the known po_items one.    */
SELECT  OBJECT_NAME(i.object_id) AS table_name,
        i.name AS index_name, i2.name AS other_index,
        i.has_filter, i2.has_filter
FROM    sys.indexes i
JOIN    sys.indexes i2
        ON i2.object_id = i.object_id AND i2.index_id > i.index_id
       AND i2.type = 2 AND i.type = 2
WHERE   OBJECT_SCHEMA_NAME(i.object_id) = N'dbo'
  AND   EXISTS (
        SELECT 1 FROM sys.index_columns a
        JOIN   sys.index_columns b
               ON b.object_id = a.object_id AND b.index_id = i2.index_id
              AND b.key_ordinal = 1 AND b.column_id = a.column_id
        WHERE  a.object_id = i.object_id AND a.index_id = i.index_id AND a.key_ordinal = 1)
ORDER BY table_name, index_name;
GO


/* =====================================================================
   SECTION 5. SEQUENCES
   ===================================================================== */

/* 5.1 Sequences and their current values.
   EXPECT: pr_number_seq, po_number_seq, gr_number_seq, NO CYCLE, and
   current_value >= 1 after first use (NULL before first use).        */
SELECT  name, start_value, increment, minimum_value, maximum_value,
        is_cycling, cache_size, current_value
FROM    sys.sequences
WHERE   schema_id = SCHEMA_ID('dbo')
ORDER BY name;
GO

/* 5.2 Document numbers already in use (helps confirm the format the
   application must generate, e.g. PR-2026-00001).                    */
SELECT TOP (20) pr_id, pr_number, created_at FROM dbo.purchase_requisitions ORDER BY pr_id DESC;
SELECT TOP (20) po_id, po_number, created_at FROM dbo.purchase_orders       ORDER BY po_id DESC;
SELECT TOP (20) receipt_id, receipt_number, created_at FROM dbo.goods_receipts ORDER BY receipt_id DESC;
GO


/* =====================================================================
   SECTION 6. REFERENCE DATA  (expected 6 / 4 / 9 / 9 / 5 / 9 / 3 / 6 / 5)
   ===================================================================== */

/* 6.1 Reference-data counts. EXPECT: all OK.                         */
SELECT  data_set, expected, actual,
        CASE WHEN expected = actual THEN 'OK' ELSE 'CHECK' END AS status
FROM (
    SELECT N'roles'                AS data_set,  6 AS expected, (SELECT COUNT(*) FROM dbo.roles)                AS actual
    UNION ALL SELECT N'departments',              4, (SELECT COUNT(*) FROM dbo.departments)
    UNION ALL SELECT N'users',                    9, (SELECT COUNT(*) FROM dbo.users)
    UNION ALL SELECT N'user_roles',               9, (SELECT COUNT(*) FROM dbo.user_roles)
    UNION ALL SELECT N'categories',               5, (SELECT COUNT(*) FROM dbo.categories)
    UNION ALL SELECT N'items',                    9, (SELECT COUNT(*) FROM dbo.items)
    UNION ALL SELECT N'approval_rules',           3, (SELECT COUNT(*) FROM dbo.approval_rules)
    UNION ALL SELECT N'approval_rule_levels',     6, (SELECT COUNT(*) FROM dbo.approval_rule_levels)
    UNION ALL SELECT N'suppliers',                5, (SELECT COUNT(*) FROM dbo.suppliers)
    UNION ALL SELECT N'supplier_categories',      5, (SELECT COUNT(*) FROM dbo.supplier_categories)
    UNION ALL SELECT N'supplier_documents',       5, (SELECT COUNT(*) FROM dbo.supplier_documents)
) t;
GO

/* 6.2 Users with their department, manager and roles.
   EXPECT: 9 rows; emp1/emp2/mgr.it/mgr.hr have a manager;
   fin@proc.com, proc@proc.com, admin@proc.com have manager NULL (known
   gap for approval routing - see report).                            */
SELECT  u.user_id, u.email, u.status,
        d.name AS department_name,
        m.email AS manager_email,
        u.manager_id,
        STRING_AGG(r.role_name, N', ') WITHIN GROUP (ORDER BY r.role_name) AS roles
FROM    dbo.users u
LEFT JOIN dbo.departments d ON d.department_id = u.department_id
LEFT JOIN dbo.users       m ON m.user_id = u.manager_id
LEFT JOIN dbo.user_roles  ur ON ur.user_id = u.user_id
LEFT JOIN dbo.roles       r  ON r.role_id = ur.role_id
GROUP BY u.user_id, u.email, u.status, d.name, m.email, u.manager_id
ORDER BY u.user_id;
GO

/* 6.3 Departments and their heads.
   EXPECT: 4 rows. KNOWN GAP: Finance and Operations have head_user_id
   NULL, so DEPT_HEAD approval cannot be resolved for those departments. */
SELECT  d.department_id, d.name, d.budget_limit, d.is_active,
        d.head_user_id, h.email AS head_email, h.department_id AS head_department_id
FROM    dbo.departments d
LEFT JOIN dbo.users h ON h.user_id = d.head_user_id
ORDER BY d.department_id;
GO

/* 6.4 Approval rules and their levels.
   EXPECT: 3 rules (0-10k = 1 level, 10k-100k = 2 levels, >100k = 3). */
SELECT  ar.rule_id, ar.name, ar.min_amount, ar.max_amount, ar.is_active,
        ISNULL(d.name, N'(all departments)') AS department_scope,
        ISNULL(c.name, N'(all categories)')  AS category_scope,
        STRING_AGG(CONCAT(arl.level_no, N':', arl.approver_role), N', ')
            WITHIN GROUP (ORDER BY arl.level_no) AS approval_levels,
        COUNT(arl.level_id) AS level_count
FROM    dbo.approval_rules ar
LEFT JOIN dbo.departments  d   ON d.department_id = ar.department_id
LEFT JOIN dbo.categories   c   ON c.category_id   = ar.category_id
LEFT JOIN dbo.approval_rule_levels arl ON arl.rule_id = ar.rule_id
GROUP BY ar.rule_id, ar.name, ar.min_amount, ar.max_amount, ar.is_active, d.name, c.name
ORDER BY ar.min_amount;
GO

/* 6.5 Overlapping active rules with the same scope (ambiguous rule
   selection). EXPECT: 0 rows.                                        */
SELECT  a.rule_id AS rule_a, b.rule_id AS rule_b,
        a.min_amount AS a_min, a.max_amount AS a_max,
        b.min_amount AS b_min, b.max_amount AS b_max
FROM    dbo.approval_rules a
JOIN    dbo.approval_rules b
        ON b.rule_id > a.rule_id
       AND ISNULL(a.department_id, 0) = ISNULL(b.department_id, 0)
       AND ISNULL(a.category_id,   0) = ISNULL(b.category_id,   0)
       AND a.is_active = 1 AND b.is_active = 1
       AND a.min_amount <= b.max_amount
       AND b.min_amount <= a.max_amount;
GO

/* 6.6 Suppliers with categories and documents.
   EXPECT: 5 rows; one PENDING supplier (ComfortWorks).               */
SELECT  s.supplier_id, s.name, s.status, s.tax_id, s.rating,
        COUNT(DISTINCT sc.category_id) AS category_count,
        COUNT(DISTINCT sd.doc_id)      AS document_count
FROM    dbo.suppliers s
LEFT JOIN dbo.supplier_categories sc ON sc.supplier_id = s.supplier_id
LEFT JOIN dbo.supplier_documents  sd ON sd.supplier_id = s.supplier_id
GROUP BY s.supplier_id, s.name, s.status, s.tax_id, s.rating
ORDER BY s.supplier_id;
GO

/* 6.7 Item and category distribution. EXPECT: 9 items across 5
   categories, with IT Hardware holding 3.                            */
SELECT  c.category_id, c.name AS category_name, COUNT(i.item_id) AS item_count
FROM    dbo.categories c
LEFT JOIN dbo.items i ON i.category_id = c.category_id
GROUP BY c.category_id, c.name
ORDER BY c.category_id;
GO


/* =====================================================================
   SECTION 7. WORKFLOW AND DATA INTEGRITY ANOMALIES
   All checks below EXPECT 0 rows unless stated otherwise.
   ===================================================================== */

/* 7.1 PO line points at a requisition line from a DIFFERENT requisition.
   (No composite FK enforces pr_item_id belongs to po.pr_id.)         */
SELECT  poi.po_item_id, poi.po_id, po.pr_id AS po_pr_id,
        poi.pr_item_id, ri.pr_id AS item_pr_id
FROM    dbo.po_items poi
JOIN    dbo.purchase_orders   po ON po.po_id = poi.po_id
JOIN    dbo.requisition_items ri ON ri.pr_item_id = poi.pr_item_id
WHERE   ri.pr_id <> po.pr_id;
GO

/* 7.2 Goods-receipt line points at a PO line from a DIFFERENT PO.    */
SELECT  gri.id, gri.receipt_id, gr.po_id AS receipt_po_id,
        gri.po_item_id, poi.po_id AS po_item_po_id
FROM    dbo.goods_receipt_items gri
JOIN    dbo.goods_receipts gr  ON gr.receipt_id = gri.receipt_id
JOIN    dbo.po_items       poi ON poi.po_item_id = gri.po_item_id
WHERE   gr.po_id <> poi.po_id;
GO

/* 7.3 Denormalised po_items.quantity_received disagrees with the sum of
   goods_receipt_items. (No trigger keeps them in sync.)              */
SELECT  poi.po_item_id, poi.po_id, poi.quantity_ordered,
        poi.quantity_received AS stored_received,
        ISNULL(SUM(gri.quantity_received), 0) AS receipt_sum,
        ISNULL(SUM(gri.quantity_received), 0) - poi.quantity_received AS difference
FROM    dbo.po_items poi
LEFT JOIN dbo.goods_receipt_items gri ON gri.po_item_id = poi.po_item_id
GROUP BY poi.po_item_id, poi.po_id, poi.quantity_ordered, poi.quantity_received
HAVING  poi.quantity_received <> ISNULL(SUM(gri.quantity_received), 0);
GO

/* 7.4 Over-receipt: receipts exceed the ordered quantity on a line.  */
SELECT  poi.po_item_id, poi.po_id, poi.quantity_ordered,
        ISNULL(SUM(gri.quantity_received), 0) AS receipt_sum
FROM    dbo.po_items poi
JOIN    dbo.goods_receipt_items gri ON gri.po_item_id = poi.po_item_id
GROUP BY poi.po_item_id, poi.po_id, poi.quantity_ordered
HAVING  ISNULL(SUM(gri.quantity_received), 0) > poi.quantity_ordered;
GO

/* 7.5 Requisition header total != sum of its lines.                 */
SELECT  pr.pr_id, pr.pr_number, pr.total_amount AS header_total,
        ISNULL(SUM(ri.line_total), 0) AS line_total_sum
FROM    dbo.purchase_requisitions pr
LEFT JOIN dbo.requisition_items ri ON ri.pr_id = pr.pr_id
GROUP BY pr.pr_id, pr.pr_number, pr.total_amount
HAVING  pr.total_amount <> ISNULL(SUM(ri.line_total), 0);
GO

/* 7.6 PO header total != sum of its lines.                          */
SELECT  po.po_id, po.po_number, po.total_amount AS header_total,
        ISNULL(SUM(poi.line_total), 0) AS line_total_sum
FROM    dbo.purchase_orders po
LEFT JOIN dbo.po_items poi ON poi.po_id = po.po_id
GROUP BY po.po_id, po.po_number, po.total_amount
HAVING  po.total_amount <> ISNULL(SUM(poi.line_total), 0);
GO

/* 7.7 Line totals that do not equal quantity x unit price.          */
SELECT  N'requisition_items' AS source, ri.pr_item_id AS id,
        ri.quantity, ri.estimated_unit_price, ri.line_total,
        ri.quantity * ri.estimated_unit_price AS expected_total
FROM    dbo.requisition_items ri
WHERE   ri.line_total <> ri.quantity * ri.estimated_unit_price
UNION ALL
SELECT  N'po_items', poi.po_item_id,
        poi.quantity_ordered, poi.unit_price, poi.line_total,
        poi.quantity_ordered * poi.unit_price
FROM    dbo.po_items poi
WHERE   poi.line_total <> poi.quantity_ordered * poi.unit_price;
GO

/* 7.8 A live PO exists for a requisition that is not APPROVED/PO_CREATED. */
SELECT  po.po_id, po.po_number, po.status AS po_status,
        pr.pr_id, pr.pr_number, pr.status AS pr_status
FROM    dbo.purchase_orders po
JOIN    dbo.purchase_requisitions pr ON pr.pr_id = po.pr_id
WHERE   po.status <> N'CANCELLED'
  AND   pr.status NOT IN (N'APPROVED', N'PO_CREATED');
GO

/* 7.9 Requisition is IN_APPROVAL but has no open approval step.      */
SELECT  pr.pr_id, pr.pr_number, pr.status, pr.current_level
FROM    dbo.purchase_requisitions pr
WHERE   pr.status = N'IN_APPROVAL'
  AND   NOT EXISTS (SELECT 1 FROM dbo.approval_steps s
                    WHERE s.pr_id = pr.pr_id AND s.status IN (N'WAITING', N'PENDING'));
GO

/* 7.10 Requisition is APPROVED/REJECTED but still has open steps.    */
SELECT  pr.pr_id, pr.pr_number, pr.status, COUNT(s.step_id) AS open_steps
FROM    dbo.purchase_requisitions pr
JOIN    dbo.approval_steps s ON s.pr_id = pr.pr_id
WHERE   pr.status IN (N'APPROVED', N'REJECTED', N'PO_CREATED')
  AND   s.status IN (N'WAITING', N'PENDING')
GROUP BY pr.pr_id, pr.pr_number, pr.status;
GO

/* 7.11 Step status distribution. Reveals whether the app creates steps
   as WAITING (schema default) or PENDING (what the dashboard counts).
   The dashboard counts ONLY 'PENDING', so WAITING steps are invisible. */
SELECT  status, COUNT(*) AS step_count,
        SUM(CASE WHEN due_date IS NOT NULL AND due_date < SYSDATETIME() THEN 1 ELSE 0 END) AS past_due
FROM    dbo.approval_steps
GROUP BY status
ORDER BY status;
GO

/* 7.12 Overdue flag drift: past-due but is_overdue = 0.             */
SELECT  COUNT(*) AS stale_not_overdue
FROM    dbo.approval_steps
WHERE   status IN (N'WAITING', N'PENDING')
  AND   due_date < SYSDATETIME()
  AND   is_overdue = 0;
GO

/* 7.13 Overdue flag drift: closed but is_overdue = 1.               */
SELECT  COUNT(*) AS stale_still_overdue
FROM    dbo.approval_steps
WHERE   status NOT IN (N'WAITING', N'PENDING')
  AND   is_overdue = 1;
GO

/* 7.14 Approval step assigned to a user who does not hold the step's
   role at all.                                                      */
SELECT  s.step_id, s.pr_id, s.level_no, s.approver_role,
        u.email AS approver_email
FROM    dbo.approval_steps s
JOIN    dbo.users u ON u.user_id = s.approver_id
WHERE   NOT EXISTS (
        SELECT 1 FROM dbo.user_roles ur
        JOIN   dbo.roles r ON r.role_id = ur.role_id
        WHERE  ur.user_id = s.approver_id AND r.role_name = s.approver_role);
GO

/* 7.15 Duplicate step levels per requisition (the UNIQUE constraint
   should make this impossible; proves it is present).               */
SELECT  pr_id, level_no, COUNT(*) AS copies
FROM    dbo.approval_steps
GROUP BY pr_id, level_no
HAVING  COUNT(*) > 1;
GO

/* 7.16 Users with no role, and roles with no user.                  */
SELECT  N'user with no role' AS problem, u.user_id AS id, u.email AS detail
FROM    dbo.users u
WHERE   NOT EXISTS (SELECT 1 FROM dbo.user_roles ur WHERE ur.user_id = u.user_id)
UNION ALL
SELECT  N'role with no user', r.role_id, r.role_name
FROM    dbo.roles r
WHERE   NOT EXISTS (SELECT 1 FROM dbo.user_roles ur WHERE ur.role_id = r.role_id);
GO

/* 7.17 Active employees/managers without a manager line.            */
SELECT  u.user_id, u.email, u.status,
        STRING_AGG(r.role_name, N', ') AS roles
FROM    dbo.users u
JOIN    dbo.user_roles ur ON ur.user_id = u.user_id
JOIN    dbo.roles r       ON r.role_id = ur.role_id
WHERE   u.manager_id IS NULL
  AND   u.status = N'ACTIVE'
GROUP BY u.user_id, u.email, u.status
ORDER BY u.user_id;
GO

/* 7.18 Department head belongs to a different department, or has none. */
SELECT  d.department_id, d.name AS department,
        u.email AS head_email, u.department_id AS head_department_id
FROM    dbo.departments d
JOIN    dbo.users u ON u.user_id = d.head_user_id
WHERE   u.department_id IS NULL OR u.department_id <> d.department_id;
GO

/* 7.19 Self-managed user.                                           */
SELECT  user_id, email FROM dbo.users WHERE manager_id = user_id;
GO

/* 7.20 Manager hierarchy cycle (any chain deeper than 50 hops).     */
WITH chain AS (
    SELECT  u.user_id AS start_id, u.user_id, u.manager_id, 1 AS depth
    FROM    dbo.users u
    WHERE   u.manager_id IS NOT NULL
    UNION ALL
    SELECT  c.start_id, u.user_id, u.manager_id, c.depth + 1
    FROM    chain c
    JOIN    dbo.users u ON u.user_id = c.manager_id
    WHERE   c.depth < 50
)
SELECT start_id, MAX(depth) AS max_depth
FROM   chain
GROUP BY start_id
HAVING MAX(depth) >= 50;
GO

/* 7.21 Same goods-receipt line entered twice on one receipt.        */
SELECT  receipt_id, po_item_id, COUNT(*) AS copies
FROM    dbo.goods_receipt_items
GROUP BY receipt_id, po_item_id
HAVING  COUNT(*) > 1;
GO

/* 7.22 Receipt dated before the PO order date.                      */
SELECT  gr.receipt_id, gr.receipt_number, gr.received_date,
        po.po_id, po.po_number, po.order_date
FROM    dbo.goods_receipts gr
JOIN    dbo.purchase_orders po ON po.po_id = gr.po_id
WHERE   gr.received_date < po.order_date;
GO

/* 7.23 Open PO from a supplier that is not ACTIVE.                  */
SELECT  po.po_id, po.po_number, po.status, s.supplier_id, s.name, s.status AS supplier_status
FROM    dbo.purchase_orders po
JOIN    dbo.suppliers s ON s.supplier_id = po.supplier_id
WHERE   po.status IN (N'CREATED', N'SENT_TO_SUPPLIER', N'ACKNOWLEDGED', N'PARTIALLY_RECEIVED')
  AND   s.status <> N'ACTIVE';
GO

/* 7.24 PO status vs fulfilment: status says RECEIVED but quantities
   are not fully received (or vice versa).                           */
SELECT  po.po_id, po.po_number, po.status,
        SUM(poi.quantity_ordered)  AS ordered,
        SUM(poi.quantity_received) AS received
FROM    dbo.purchase_orders po
JOIN    dbo.po_items poi ON poi.po_id = po.po_id
GROUP BY po.po_id, po.po_number, po.status
HAVING (po.status = N'RECEIVED' AND SUM(poi.quantity_received) < SUM(poi.quantity_ordered))
    OR (po.status = N'PARTIALLY_RECEIVED' AND (SUM(poi.quantity_received) = 0
                                               OR SUM(poi.quantity_received) >= SUM(poi.quantity_ordered)));
GO

/* 7.25 Negative or impossible money values (checks should prevent it). */
SELECT  N'purchase_requisitions' AS source, pr_id AS id, total_amount AS amount
FROM    dbo.purchase_requisitions WHERE total_amount < 0
UNION ALL
SELECT  N'purchase_orders', po_id, total_amount FROM dbo.purchase_orders WHERE total_amount < 0
UNION ALL
SELECT  N'requisition_items', pr_item_id, line_total FROM dbo.requisition_items WHERE line_total < 0
UNION ALL
SELECT  N'po_items', po_item_id, line_total FROM dbo.po_items WHERE line_total < 0;
GO

/* 7.26 Status values outside the documented sets (should be impossible
   while the CHECK constraints exist and are trusted).                */
SELECT  N'purchase_requisitions' AS source, status, COUNT(*) AS rows
FROM    dbo.purchase_requisitions
WHERE   status NOT IN (N'DRAFT', N'IN_APPROVAL', N'APPROVED', N'REJECTED', N'CANCELLED', N'PO_CREATED')
GROUP BY status
UNION ALL
SELECT  N'purchase_orders', status, COUNT(*)
FROM    dbo.purchase_orders
WHERE   status NOT IN (N'CREATED', N'SENT_TO_SUPPLIER', N'ACKNOWLEDGED',
                       N'PARTIALLY_RECEIVED', N'RECEIVED', N'CLOSED', N'CANCELLED')
GROUP BY status
UNION ALL
SELECT  N'approval_steps', status, COUNT(*)
FROM    dbo.approval_steps
WHERE   status NOT IN (N'WAITING', N'PENDING', N'APPROVED', N'REJECTED', N'SKIPPED')
GROUP BY status;
GO

/* 7.27 Transaction data volume (documents whether sample data is loaded).
   EXPECT for a clean reference-only database: 0 / 0 / 0.
   SampleData.sql produces 8 / 5 / 3.                                */
SELECT  (SELECT COUNT(*) FROM dbo.purchase_requisitions) AS requisitions,
        (SELECT COUNT(*) FROM dbo.purchase_orders)       AS purchase_orders,
        (SELECT COUNT(*) FROM dbo.goods_receipts)        AS goods_receipts,
        (SELECT COUNT(*) FROM dbo.po_items)              AS po_items,
        (SELECT COUNT(*) FROM dbo.goods_receipt_items)   AS goods_receipt_items,
        (SELECT COUNT(*) FROM dbo.approval_steps)        AS approval_steps,
        (SELECT COUNT(*) FROM dbo.po_status_history)     AS po_status_history,
        (SELECT COUNT(*) FROM dbo.audit_logs)            AS audit_logs,
        (SELECT COUNT(*) FROM dbo.notifications)         AS notifications;
GO


/* =====================================================================
   SECTION 8. REPORTING OBJECTS: METADATA AND EXECUTION
   ===================================================================== */

/* 8.1 View/function metadata. EXPECT: 8 views + 4 inline functions,
   is_encrypted = 0, uses_ansi_nulls = 1, uses_quoted_identifier = 1.
   The two SET options matter: objects created with them OFF can break
   filtered-index DML (error 1934) in later sessions.                 */
SELECT  o.name, o.type_desc, o.create_date, o.modify_date,
        m.uses_ansi_nulls, m.uses_quoted_identifier,
        OBJECTPROPERTY(o.object_id, 'IsSchemaBound') AS is_schema_bound,
        OBJECTPROPERTY(o.object_id, 'IsEncrypted')   AS is_encrypted,
        LEN(m.definition) AS definition_length
FROM    sys.objects o
LEFT JOIN sys.sql_modules m ON m.object_id = o.object_id
WHERE   o.schema_id = SCHEMA_ID('dbo')
  AND   o.type IN ('V', 'IF', 'TF', 'FN')
ORDER BY o.type_desc, o.name;
GO

/* 8.2 Execute every view (each in its own batch so one failure does not
   hide the others). EXPECT: a row count for each, no error.          */
SELECT COUNT(*) AS vw_po_line_spend_rows FROM dbo.vw_po_line_spend;
GO

SELECT COUNT(*) AS vw_po_tracking_rows FROM dbo.vw_po_tracking;
GO

/* 8.3 Historical lateness check: a PO that arrived late but is now
   RECEIVED shows is_late = 0 in vw_po_tracking. EXPECT (design bug):
   rows where status = RECEIVED/CLOSED and last_receipt_date >
   expected_delivery but is_late = 0.                                 */
SELECT  po_id, po_number, status, expected_delivery, last_receipt_date, is_late
FROM    dbo.vw_po_tracking
WHERE   status IN (N'RECEIVED', N'CLOSED')
  AND   last_receipt_date IS NOT NULL
  AND   expected_delivery IS NOT NULL
  AND   last_receipt_date > expected_delivery
  AND   is_late = 0;
GO

SELECT COUNT(*) AS vw_requisition_status_summary_rows FROM dbo.vw_requisition_status_summary;
GO
SELECT COUNT(*) AS vw_po_status_summary_rows FROM dbo.vw_po_status_summary;
GO
SELECT * FROM dbo.vw_dashboard_summary;
GO
SELECT COUNT(*) AS vw_approval_turnaround_rows FROM dbo.vw_approval_turnaround;
GO
SELECT COUNT(*) AS vw_supplier_scorecard_rows FROM dbo.vw_supplier_scorecard;
GO
SELECT COUNT(*) AS vw_price_variance_rows FROM dbo.vw_price_variance;
GO

/* 8.4 Execute every inline table-valued function.
   EXPECT: a row count for each, no error.                            */
SELECT COUNT(*) AS fn_spend_by_department_rows
FROM   dbo.fn_spend_by_department(CONVERT(DATE, '20260101', 112), CONVERT(DATE, '20261231', 112));
GO
SELECT COUNT(*) AS fn_spend_by_category_rows
FROM   dbo.fn_spend_by_category(CONVERT(DATE, '20260101', 112), CONVERT(DATE, '20261231', 112));
GO
SELECT COUNT(*) AS fn_spend_by_supplier_rows
FROM   dbo.fn_spend_by_supplier(CONVERT(DATE, '20260101', 112), CONVERT(DATE, '20261231', 112));
GO
SELECT COUNT(*) AS fn_monthly_spend_rows
FROM   dbo.fn_monthly_spend(CONVERT(DATE, '20260101', 112), CONVERT(DATE, '20261231', 112));
GO

/* 8.5 Dashboard consistency: committed spend vs line-level spend.
   EXPECT: the two totals agree with each other and with
   SUM(purchase_orders.total_amount) for non-cancelled POs. A gap means
   header totals and line totals have drifted.                        */
SELECT  (SELECT ISNULL(SUM(total_amount), 0)
         FROM   dbo.purchase_orders WHERE status <> N'CANCELLED') AS po_header_spend,
        (SELECT ISNULL(SUM(line_total), 0)
         FROM   dbo.vw_po_line_spend WHERE po_status <> N'CANCELLED') AS po_line_spend,
        (SELECT ISNULL(SUM(total_amount), 0)
         FROM   dbo.purchase_orders WHERE status <> N'CANCELLED')
      - (SELECT ISNULL(SUM(line_total), 0)
         FROM   dbo.vw_po_line_spend WHERE po_status <> N'CANCELLED') AS difference;
GO

/* 8.6 Category spend includes lines whose item is NULL (free-text).
   EXPECT: inspect the '(Uncategorized)' bucket; a large share means
   category reporting is unreliable.                                  */
SELECT  category_id, category_name,
        COUNT(*)             AS uncategorised_lines,
        SUM(line_total)      AS line_total
FROM    dbo.vw_po_line_spend
WHERE   po_status <> N'CANCELLED'
  AND   item_id IS NULL
GROUP BY category_id, category_name
ORDER BY category_id;
GO


/* =====================================================================
   SECTION 9. OBJECT-LEVEL PERMISSIONS THE APPLICATION NEEDS
   ===================================================================== */

/* 9.1 Effective permissions on the main tables.
   EXPECT: SELECT/INSERT/UPDATE/DELETE (or appropriate subset) for
   dbo.purchase_orders, dbo.po_items, dbo.approval_steps, dbo.users.   */
SELECT  N'dbo.purchase_orders' AS object_name, permission_name, state_desc
FROM    fn_my_permissions(N'dbo.purchase_orders', 'OBJECT')
UNION ALL
SELECT  N'dbo.po_items', permission_name, state_desc
FROM    fn_my_permissions(N'dbo.po_items', 'OBJECT')
UNION ALL
SELECT  N'dbo.approval_steps', permission_name, state_desc
FROM    fn_my_permissions(N'dbo.approval_steps', 'OBJECT')
UNION ALL
SELECT  N'dbo.users', permission_name, state_desc
FROM    fn_my_permissions(N'dbo.users', 'OBJECT')
ORDER BY object_name, permission_name;
GO

/* 9.2 Sequence permissions. NEXT VALUE FOR requires UPDATE on the
   sequence object. EXPECT: UPDATE for pr_number_seq, po_number_seq and
   gr_number_seq. Missing UPDATE = document numbering fails at runtime. */
SELECT  N'dbo.pr_number_seq' AS sequence_name, permission_name, state_desc
FROM    fn_my_permissions(N'dbo.pr_number_seq', 'OBJECT')
UNION ALL
SELECT  N'dbo.po_number_seq', permission_name, state_desc
FROM    fn_my_permissions(N'dbo.po_number_seq', 'OBJECT')
UNION ALL
SELECT  N'dbo.gr_number_seq', permission_name, state_desc
FROM    fn_my_permissions(N'dbo.gr_number_seq', 'OBJECT')
ORDER BY sequence_name, permission_name;
GO

/* 9.3 Which database role grants the application login its rights.
   EXPECT: db_datareader + db_datawriter, or an explicit app role.     */
SELECT  r.name AS role_name
FROM    sys.database_role_members rm
JOIN    sys.database_principals r ON r.principal_id = rm.role_principal_id
JOIN    sys.database_principals m ON m.principal_id = rm.member_principal_id
WHERE   m.name = USER_NAME();
GO


/* =====================================================================
   END OF READ-ONLY AUDIT
   ===================================================================== */
PRINT 'Read-only audit completed.';
GO
