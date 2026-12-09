# Procura: Project Documentation

## 1. Introduction
Procura is an enterprise procurement system. It manages the full purchasing cycle: requisition, approval, purchase order, goods receipt, and reporting. The goals are controlled spending (budgets and approval rules), accountability (an audit trail and status history), and visibility (dashboards and reports).

## 2. Architecture
```
 Browser (React + Vite)
        |  HTTPS / JSON  (/api/...)
        v
 Spring Boot REST API  ---->  Google Gemini API (optional assistant)
        |  JPA / JDBC
        v
 Microsoft SQL Server (tables, views, functions, sequences)
```
- **Frontend:** single-page application. Pages are grouped by role.
- **Backend:** REST API. Controllers call services, services call JPA repositories. Role checks run on the server for every request.
- **Database:** SQL Server holds the master data, workflow data and reporting views.

## 3. User Roles and Permissions
| Role | Main permissions |
|---|---|
| ADMIN | Manage users, roles (read-only), departments, categories, items, suppliers, approval rules; run all reports |
| EMPLOYEE | Browse items; create, edit, submit and cancel own requisitions; view own purchase orders |
| MANAGER | Approve or reject requisitions of direct reports (level 1) |
| DEPT_HEAD | Approve or reject department requisitions (level 2); view department spend |
| FINANCE | Approve high-value requisitions (level 3); budget variance, spend overview, approval history |
| PROCUREMENT | Create and manage purchase orders; manage suppliers and compliance documents; record goods receipts |

Permissions are enforced server-side. Hiding a menu item is never the only protection.

## 4. Business Workflow
1. **Requisition:** an employee creates a requisition with line items (draft), then submits it.
2. **Approval routing:** the system selects the first active approval rule whose amount band matches the total.
   | Band | Levels |
   |---|---|
   | Low value (up to 10,000) | Manager |
   | Medium value (up to 1,00,000) | Manager, Department Head |
   | High value (above 1,00,000) | Manager, Department Head, Finance |
3. **Decision:** each approver approves or rejects with comments. Approval moves the request to the next level; the last approval marks it APPROVED. A rejection ends the workflow (REJECTED).
4. **Purchase order:** procurement creates a purchase order from an APPROVED requisition and a supplier. Only one live purchase order exists per requisition.
5. **PO lifecycle:** CREATED, SENT_TO_SUPPLIER, ACKNOWLEDGED, PARTIALLY_RECEIVED, RECEIVED, CLOSED, or CANCELLED. Every change is recorded in the status history.
6. **Goods receipt:** received quantities are recorded against PO lines. Partial receipts are allowed until each line is complete.
7. **Reporting:** dashboards and reports read the committed and received values.

### Requisition statuses
DRAFT, IN_APPROVAL, APPROVED, REJECTED, CANCELLED, PO_CREATED.

### Approval step statuses
WAITING, PENDING, APPROVED, REJECTED, SKIPPED.

## 5. Database Design
Database: `EnterpriseProcurement` (SQL Server).

**Security and master data:** `roles`, `users`, `user_roles`, `departments`, `categories`, `items`.

**Suppliers:** `suppliers`, `supplier_documents`, `supplier_categories`, `supplier_performance`.

**Approval configuration:** `approval_rules`, `approval_rule_levels`.

**Requisition workflow:** `purchase_requisitions`, `requisition_items`, `approval_steps`.

**Purchasing:** `purchase_orders`, `po_items`, `goods_receipts`, `goods_receipt_items`, `po_status_history`.

**Cross-cutting:** `audit_logs`, `notifications`.

**Sequences for document numbers:** `pr_number_seq`, `po_number_seq`, `gr_number_seq`.

**Reporting views:** `vw_po_line_spend`, `vw_po_tracking`, `vw_requisition_status_summary`, `vw_po_status_summary`, `vw_dashboard_summary`, `vw_approval_turnaround`, `vw_supplier_scorecard`, `vw_price_variance`.

**Reporting functions (date range):** `fn_spend_by_department`, `fn_spend_by_category`, `fn_spend_by_supplier`, `fn_monthly_spend`.

### Key integrity rules
- Line totals must equal quantity multiplied by unit price (check constraints).
- Received quantity can never exceed ordered quantity.
- Only one non-cancelled purchase order per requisition (unique filtered index).
- Supplier tax IDs are unique when provided.
- Text fields cannot be blank, and amounts cannot be negative.

### Scripts
| File | Purpose |
|---|---|
| `database/01_setup_full.sql` | Drops and recreates the database, schema, reference data, reporting views and functions |
| `database/04_sample_data_optional.sql` | Optional demo requisitions, purchase orders and receipts |
| `database/05_verify_database.sql` | Read-only health check |

## 6. Backend Overview
- **Language and framework:** Java 17, Spring Boot 3.3.5.
- **Layers:** controller, service, repository (Spring Data JPA), entity and DTO.
- **Validation:** Bean Validation on request objects.
- **Exports:** PDF through OpenPDF and Excel through Apache POI.
- **API documentation:** Swagger UI at `/swagger-ui/index.html`.
- **Tests:** unit and integration tests run with `mvn test`.

### Main API groups
| Area | Examples |
|---|---|
| Authentication | sign in, current user |
| Administration | users, departments, categories, items, approval rules, roles (read-only) |
| Suppliers | list, create, documents, verification, scorecard |
| Requisitions | create, edit, submit, cancel, list by role |
| Approvals | pending, approve, reject, history, overdue |
| Purchase orders | create from requisition, change status, track |
| Goods receipts | record full or partial receipts |
| Reports | nine report types with PDF and Excel export |
| Dashboards | summary counts per role |
| Notifications | list, mark read, unread count |
| Assistant (optional) | `POST /api/assistant/chat` |

See Swagger UI for the full list of endpoints, request formats and responses.

## 7. Frontend Overview
- **Stack:** React, TypeScript, Vite.
- **Layout:** a shared application shell with a role-based sidebar, header greeting, notifications and a user card.
- **Pages by role:** administrator (dashboard, users, roles, departments, categories, items, suppliers, approval rules, reports), employee (dashboard, browse items, create requisition, my requisitions), manager and department head (dashboards, approvals, history, team or department requisitions and spend), finance (budget approvals, approval history, spend overview, budget variance, reports), procurement (dashboard, supplier directory, approved requisitions, purchase orders, goods receipts, reports).
- **Design:** green brand palette with reusable status badges, tables, empty states and a chat widget.
- **API access:** requests to `/api/...` with the signed-in user's identity attached.

## 8. Reports
Nine report types, each filtered by a date range and exportable to PDF and Excel. They include spend by department, category and supplier, monthly spend, budget variance, PO tracking, approval turnaround, supplier scorecard and price variance.

## 9. AI Assistant (optional)
- Endpoint: `POST /api/assistant/chat`. Provider: Google Gemini API.
- Read-only: it answers from the signed-in user's own data through limited server-side tools and cannot approve, reject, create or edit anything.
- Configuration: `GEMINI_API_KEY` environment variable and the `assistant.model` property.
- Rate limits apply per user, and provider overload is handled with friendly messages.

## 10. Security Notes
- Passwords are stored as BCrypt hashes.
- Role checks are enforced in the backend.
- **Current limitation:** authentication is header-based (`X-User-Id`) for development and demonstration. For production, replace it with JWT or session authentication, enable HTTPS, restrict CORS to the real frontend domain, and remove demo accounts.
- Never commit database passwords or API keys. Use environment variables.

## 11. Deployment Notes
A typical setup uses three parts: the SQL Server database (for example Azure SQL Database), the Spring Boot backend packaged as a jar or Docker image, and the frontend built with `npm run build` and hosted as static files. Provide the database connection and API key through environment variables and route `/api` requests to the backend.

## 12. Testing
- Backend: `mvn test`.
- Manual test flow: raise a requisition as an employee, approve it through every required level, create a purchase order, record a partial then full goods receipt, and export a report.

## 13. Future Improvements
- JWT authentication and refresh tokens.
- Email notifications and approval reminders.
- Live dashboard charts and trend analysis.
- Supplier portal for order acknowledgement.
- Multi-currency support and tax handling.
