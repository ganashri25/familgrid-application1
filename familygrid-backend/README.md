# FamilyGrid Backend (Kotlin + Ktor + Secure PostgreSQL)

REST API using Ktor 3, HikariCP, and PostgreSQL JDBC with parameterized queries and environment-based credentials.

## Security Features
- **No hardcoded credentials:** `DB_URL`, `DB_USER`, and `DB_PASSWORD` are read exclusively from environment variables.
- **SSL/TLS support:** Configure `DB_SSL_MODE` (`prefer` locally, `require` or `verify-full` in production).
- **SQL injection protection:** All queries use `PreparedStatement` with bound parameters.
- **Safe errors:** PostgreSQL `SQLSTATE` errors (`23505`, `23503`, `23514`, `22P02`) are mapped to clean JSON messages without leaking SQL internals, stack traces, or credentials.
- **Password privacy:** `GET /api/users` never selects or returns `password_hash`.
- **Clean shutdown:** HikariCP pool closes gracefully on `ApplicationStopped`.

## API Endpoints
- `GET /api/health` — backend, database, and `sslMode` status
- `GET /api/users` — user summaries (no password hashes)
- `GET /api/members`, `POST /api/members`
- `GET /api/measurements[?memberId=<uuid>]`, `POST /api/measurements`
- `GET /api/brands`, `POST /api/brands`
- `GET /api/sizes[?memberId=<uuid>]`, `POST /api/sizes`
- `GET /api/purchases[?memberId=<uuid>]`, `POST /api/purchases`
- `GET /api/notes[?memberId=<uuid>]`, `POST /api/notes`

## Run Locally (PowerShell)
```powershell
$env:DB_URL="jdbc:postgresql://localhost:5432/familygrid"
$env:DB_USER="familygrid_user"
$env:DB_PASSWORD="your_strong_password"
$env:DB_SSL_MODE="prefer"
cd familygrid-backend
gradle run
```
