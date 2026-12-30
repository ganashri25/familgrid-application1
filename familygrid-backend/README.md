# FamilyGrid Backend (Kotlin + Ktor + PostgreSQL)

Lightweight Kotlin REST API using Ktor 3, HikariCP, and PostgreSQL JDBC.

## Folder Structure
```text
familygrid-backend/
├── build.gradle.kts
├── settings.gradle.kts
├── gradle.properties
├── .env.example
└── src/main/
    ├── kotlin/com/familygrid/
    │   ├── Application.kt
    │   ├── config/DatabaseConfig.kt
    │   ├── models/Models.kt
    │   └── routes/ApiRoutes.kt
    └── resources/logback.xml
```

## Endpoints
- `GET /` — quick alive check
- `GET /api/health` — returns backend + PostgreSQL connection status
- `GET /api/members` — returns family members (`source: "postgres"` or `"fallback"`)
- `POST /api/members` — inserts a new member into PostgreSQL
- `GET /api/events` — returns upcoming family events

## Run
Requires JDK 21 and Gradle (or Android Studio / IntelliJ IDEA, which includes Gradle).

```powershell
cd familygrid-backend
gradle run
```

To build without running:
```powershell
gradle build
```
