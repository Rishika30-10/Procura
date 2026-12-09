# Procura: Enterprise Procurement System

> Procurement, Made Simple

Procura is a full-stack enterprise procurement application. It takes a purchase request from the first requisition, through multi-level approval, purchase order creation and goods receipt, to reports and dashboards. Every role sees its own workspace, and permissions are enforced on the server.

## Table of Contents
- [Features](#features)
- [User Roles](#user-roles)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup Instructions](#setup-instructions)
- [Demo Accounts](#demo-accounts)
- [Usage](#usage)
- [AI Assistant (optional)](#ai-assistant-optional)
- [Documentation](#documentation)
- [Known Limitations](#known-limitations)
- [License](#license)

## Features
- **Requisitions:** employees create, edit and submit purchase requisitions with line items.
- **Amount-based approvals:** approval levels (Manager, Department Head, Finance) are chosen from configurable amount bands, not fixed levels.
- **Purchase orders:** procurement officers turn approved requisitions into purchase orders and track them from created to closed.
- **Goods receipts:** partial deliveries are recorded until the order is complete.
- **Supplier management:** supplier directory, compliance documents, verification and performance scoring.
- **Master data:** users, roles, departments, categories, items and approval rules managed by the administrator.
- **Budgets:** department budget limits with budget-versus-committed-spend tracking.
- **Reports:** nine report types with PDF and Excel export.
- **Dashboards:** a dashboard for every role with live counts.
- **Notifications:** in-app notifications for approvals, overdue items and order updates.
- **AI assistant (optional):** a read-only chat assistant that answers questions about the user's own data.

## User Roles
| Role | What they do |
|---|---|
| Administrator | Manages users, departments, categories, items, suppliers, approval rules and reports |
| Employee | Browses items, creates and tracks requisitions |
| Manager | First-level approver for the team's requisitions |
| Department Head | Second-level approver; department requisitions and spend |
| Finance | Final approver for high-value requests; budget approvals, spend overview and budget variance |
| Procurement | Creates purchase orders, manages suppliers, records goods receipts |

## Tech Stack
| Layer | Technology |
|---|---|
| Backend | Java 17, Spring Boot 3.3.5, Spring Web, Spring Data JPA (Hibernate), Spring Security (BCrypt) |
| Database | Microsoft SQL Server |
| API docs | springdoc OpenAPI (Swagger UI) |
| Exports | OpenPDF (PDF), Apache POI (Excel) |
| Frontend | React, TypeScript, Vite |
| AI assistant | Google Gemini API (optional) |

## Project Structure
```
.
├── backend/      Spring Boot application (REST API)
├── frontend/     React + Vite web application
├── database/     SQL scripts (schema, reference data, sample data)
├── docs/         Project documentation
├── LICENSE
└── README.md
```

## Prerequisites
- Java JDK 17
- Maven (or use the included `mvnw`)
- Node.js 18 or later and npm
- Microsoft SQL Server (2019 or later) and SQL Server Management Studio (SSMS)

## Setup Instructions

### 1. Database
1. Open SSMS and connect to your SQL Server instance.
2. Open the script `database/01_setup_full.sql` and run it. **It deletes and recreates the `EnterpriseProcurement` database.**
3. (Optional) Run `database/04_sample_data_optional.sql` to load demo requisitions, purchase orders and receipts.

### 2. Backend
1. The default configuration in `backend/src/main/resources/application.properties` connects to a local SQL Server using Windows Authentication:
   ```
   spring.datasource.url=jdbc:sqlserver://localhost:1433;databaseName=EnterpriseProcurement;integratedSecurity=true;encrypt=true;trustServerCertificate=true
   ```
   Windows Authentication needs the Microsoft JDBC authentication library (`mssql-jdbc_auth` DLL) on the Java library path. To use a SQL Server login instead, remove `integratedSecurity=true` and add `spring.datasource.username` and `spring.datasource.password`.
2. Start the backend:
   ```
   cd backend
   mvn spring-boot:run
   ```
3. The API runs at `http://localhost:8080`. Swagger UI is at `http://localhost:8080/swagger-ui/index.html`.

### 3. Frontend
```
cd frontend
npm install
npm run dev
```
Open the URL printed in the terminal (usually `http://localhost:5173`). The frontend sends `/api` requests to the backend on port 8080.

## Demo Accounts
Password for all accounts: `Password@123`

| Role | Email |
|---|---|
| Administrator | admin@proc.com |
| Employee | emp1@proc.com |
| Manager | mgr.it@proc.com |
| Department Head | head.it@proc.com |
| Finance | fin@proc.com |
| Procurement | proc@proc.com |

## Usage
1. Sign in as **Employee** and create a requisition (Create Requisition, add items, Submit).
2. Sign in as **Manager**, then **Department Head** and **Finance** as the amount requires, and approve it under Pending Approvals.
3. Sign in as **Procurement**, open Approved Requisitions, and generate a purchase order for a supplier.
4. As Procurement, record a goods receipt (full or partial) against the purchase order.
5. Sign in as **Administrator** or **Finance** and open Reports or Budget Variance, then export to PDF or Excel.

## AI Assistant (optional)
The chat widget calls `POST /api/assistant/chat`. To enable it:
1. Create a free API key in Google AI Studio.
2. Set the environment variable `GEMINI_API_KEY` before starting the backend.
3. Set the model name in `application.properties` (`assistant.model=...`).

The assistant is read-only and respects each user's role. Without a key it reports that it is not configured; the rest of the app works normally.

## Documentation
Full project documentation is in [`docs/DOCUMENTATION.md`](docs/DOCUMENTATION.md): architecture, workflow, database design, roles and permissions, API overview, and deployment notes.

## Known Limitations
- Authentication is header-based (`X-User-Id`) and intended for development and demonstration. Move to JWT or session-based authentication before any real-world use.
- Demo accounts and the shared password are for testing only.

## License
This project is licensed under the MIT License. See the [LICENSE](LICENSE) file.

## Author
Your Name (add your name and email here)
