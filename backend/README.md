# Enterprise Procurement

Spring Boot 3.3 / Java 17 service for procurement requisitions, multi-level approval, purchase
orders, goods receipts, suppliers and reporting. Persistence is mapped to an existing SQL Server
database (`EnterpriseProcurement`) and Hibernate runs in `validate` mode — the schema is never
created or altered by the application.

## Prerequisites

* JDK 17+
* SQL Server (Developer/Express) with an instance on `localhost:1433`
* The `EnterpriseProcurement` database already created from the project's DDL script
  (22 tables, 9 views, 4 table-valued functions, 3 sequences). `db/audit/01_verify_readonly.sql`
  is a read-only smoke check of that schema.

### SQL Server settings

`src/main/resources/application.properties` connects with Windows integrated authentication:

```
jdbc:sqlserver://localhost:1433;databaseName=EnterpriseProcurement;integratedSecurity=true;encrypt=true;trustServerCertificate=true
```

This requires:

1. **TCP/IP enabled** on the instance. In SQL Server Configuration Manager:
   *SQL Server Network Configuration → Protocols for MSSQLSERVER → TCP/IP → Enabled*, then restart
   the `MSSQLSERVER` service. Without it JDBC fails with
   `The TCP/IP connection to the host localhost, port 1433 has failed`.
2. **Windows authentication** for your Windows account (the default for a local instance).
   Mixed-mode logins are not needed.

## Running

```bash
./mvnw spring-boot:run
```

That is all — no extra JVM flags. The integrated-authentication DLL
(`mssql-jdbc_auth-<version>.x64.dll`) is required by the driver on Windows and is fetched
automatically by Maven during `generate-resources` into `target/native/x64`, and that directory is
put on `java.library.path` for both `spring-boot:run` and the test JVM (see `pom.xml`, property
`mssql.jdbc.auth.version` — keep it in step with the `mssql-jdbc` version managed by the Spring Boot
parent).

* API docs: <http://localhost:8080/api-docs>
* Swagger UI: <http://localhost:8080/swagger-ui.html>

### Packaged jar

The jar launcher does not inherit the Maven JVM arguments, so pass the library path yourself:

```bash
./mvnw clean package -DskipTests
java -Djava.library.path=target/native/x64 -jar target/enterpriseprocurement-0.0.1-SNAPSHOT.jar
```

For IDE run configurations started outside Maven, add the same
`-Djava.library.path=<project>/target/native/x64` VM option (run `./mvnw generate-resources` once to
populate it).

## Tests

```bash
./mvnw test
```

`EnterpriseProcurementApplicationTests` boots the full context, so the suite connects to the live
database and exercises Hibernate schema validation. `mvn test` therefore needs the same SQL Server
prerequisites as running the app. Unit tests that do not need a database can be limited with e.g.
`./mvnw test -Dtest='!EnterpriseProcurementApplicationTests'`.

## Authentication (development only)

Requests are authenticated with an `X-User-Id` header carrying a numeric user ID, obtained from
`POST /api/auth/login`. This header is forgeable and is intended to be replaced by JWT +
`@PreAuthorize` in milestone 4; do not expose it publicly.

Seeded users (all with password `Password@123`):

| Email | Role |
| --- | --- |
| `admin@proc.com` | ADMIN |
| `emp1@proc.com` | EMPLOYEE |
| `mgr.it@proc.com` | MANAGER |
| `head.it@proc.com` | DEPT_HEAD |
| `fin@proc.com` | FINANCE |
| `proc@proc.com` | PROCUREMENT |

Example:

```bash
curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"emp1@proc.com","password":"Password@123"}'
# then: -H 'X-User-Id: 3'
```

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `The TCP/IP connection to the host localhost, port 1433 has failed` | TCP/IP protocol disabled, or the `MSSQLSERVER` service is not running |
| `This driver is not configured for integrated authentication` / `Unable to load authentication DLL mssql-jdbc_auth-...` | The native auth DLL is not on `java.library.path`; use `./mvnw spring-boot:run`, or pass `-Djava.library.path=target/native/x64` |
| `Schema-validation: missing table/column` | The database does not match the entity mappings; recreate it from the DDL script |
| `Failed to configure a DataSource` | The `EnterpriseProcurement` database name is wrong or does not exist |
