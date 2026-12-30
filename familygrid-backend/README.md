# FamilyGrid Backend (Kotlin + Ktor + Layered Architecture)

Clean layered REST API using **Ktor 3**, **HikariCP**, and **PostgreSQL JDBC** covering every FamilyGrid feature.

## Architecture
```text
familygrid-backend/
├── src/main/kotlin/com/familygrid/
│   ├── Application.kt                         # Ktor setup, CORS, JSON, StatusPages error mapping
│   ├── config/DatabaseConfig.kt               # Env-only credentials, SSL/TLS, HikariCP pool
│   ├── exceptions/AppExceptions.kt            # ApiException, Validation, NotFound, Conflict, DBUnavailable
│   ├── validation/Validators.kt               # UUID, email, allowlists, positive numbers, dates, ratings
│   ├── models/Models.kt                       # Serializable DTOs (Create/Update/Response)
│   ├── repositories/FamilyGridRepository.kt   # Interface + parameterized PostgreSQL JDBC impl
│   ├── services/FamilyGridService.kt          # Business rules + validation + error checks
│   ├── controllers/FamilyGridController.kt    # HTTP request/response handling
│   └── routes/ApiRoutes.kt                    # REST route bindings
└── src/test/kotlin/com/familygrid/
    └── FamilyGridApiTest.kt                   # Ktor test-host unit tests
```

## REST API Endpoints
| Resource | Endpoints |
| :--- | :--- |
| Health | `GET /api/health` |
| Users | `GET /api/users`, `POST /api/users` |
| Members | `GET /api/members`, `POST /api/members`, `GET /api/members/{id}`, `PUT /api/members/{id}`, `DELETE /api/members/{id}` |
| Measurements | `GET /api/measurements[?memberId=...]`, `POST /api/measurements`, `DELETE /api/measurements/{id}` |
| Brands | `GET /api/brands`, `POST /api/brands`, `DELETE /api/brands/{id}` |
| Sizes | `GET /api/sizes[?memberId=...]`, `POST /api/sizes`, `DELETE /api/sizes/{id}` |
| Purchases | `GET /api/purchases[?memberId=...]`, `POST /api/purchases`, `DELETE /api/purchases/{id}` |
| Notes | `GET /api/notes[?memberId=...]`, `POST /api/notes`, `DELETE /api/notes/{id}` |

## Run & Test (PowerShell)
```powershell
cd familygrid-backend
gradle test

# Run with PostgreSQL
$env:DB_URL="jdbc:postgresql://localhost:5432/familygrid"
$env:DB_USER="familygrid_user"
$env:DB_PASSWORD="your_strong_password"
$env:DB_SSL_MODE="prefer"
gradle run
```
