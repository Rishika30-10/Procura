package com.example.enterpriseprocurement.common.constants;

/**
 * Application-wide constants.
 */
public final class AppConstants {

    private AppConstants() {}

    // Role name constants (must match database values exactly)
    public static final String ROLE_ADMIN = "ADMIN";
    public static final String ROLE_PROCUREMENT = "PROCUREMENT";
    public static final String ROLE_FINANCE = "FINANCE";
    public static final String ROLE_MANAGER = "MANAGER";
    public static final String ROLE_DEPT_HEAD = "DEPT_HEAD";
    public static final String ROLE_EMPLOYEE = "EMPLOYEE";

    // Document number prefix formats
    public static final String PR_NUMBER_PREFIX = "PR";
    public static final String PO_NUMBER_PREFIX = "PO";
    public static final String GR_NUMBER_PREFIX = "GR";

    // SQL Server sequence names
    public static final String PR_SEQUENCE = "dbo.pr_number_seq";
    public static final String PO_SEQUENCE = "dbo.po_number_seq";
    public static final String GR_SEQUENCE = "dbo.gr_number_seq";

    // Header names
    public static final String USER_ID_HEADER = "X-User-Id";

    // Default pagination
    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;

    // Money precision
    public static final int MONEY_SCALE = 2;

    // Notification types
    public static final String NOTIF_APPROVAL_REQUIRED = "APPROVAL_REQUIRED";
    public static final String NOTIF_PR_APPROVED = "PR_APPROVED";
    public static final String NOTIF_PR_REJECTED = "PR_REJECTED";
    public static final String NOTIF_PO_CREATED = "PO_CREATED";

    // Report type allowlist
    public static final java.util.Set<String> VALID_REPORT_TYPES = java.util.Set.of(
        "spend-by-department",
        "spend-by-category",
        "spend-by-supplier",
        "monthly-spend",
        "supplier-scorecard",
        "approval-turnaround",
        "price-variance",
        "po-status",
        "budget-variance"
    );

    // Export format allowlist
    public static final java.util.Set<String> VALID_EXPORT_FORMATS = java.util.Set.of("pdf", "excel");

    // SupplierPerformance score constraints
    public static final double MIN_SCORE = 1.0;
    public static final double MAX_SCORE = 5.0;
}

