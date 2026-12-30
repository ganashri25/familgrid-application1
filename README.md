# FamilyGrid (Baby Steps Monorepo)

Four separate starter projects wired together with a clean REST contract:

| Project | Stack | Default Port / Target |
| :--- | :--- | :--- |
| [`familygrid-db/`](./familygrid-db/) | PostgreSQL 16 (SQL schema + seed + Docker Compose) | `localhost:5432` |
| [`familygrid-backend/`](./familygrid-backend/) | Kotlin 2.1 + Ktor 3 + HikariCP + PostgreSQL JDBC | `http://localhost:8080` |
| [`familygrid-web/`](./familygrid-web/) | React Native Web + Vite + TypeScript | `http://localhost:5173` |
| [`familygrid-mobile/`](./familygrid-mobile/) | Flutter (Material 3 + `http`) | Android Emulator (`10.0.2.2:8080`) / iOS |

## Baby-Steps Startup Order

1. **Database (`familygrid-db`)**
   ```powershell
   cd familygrid-db
   docker compose up -d
   ```
   (Or run `schema.sql` and `seed.sql` against a local PostgreSQL install using `psql`.)

2. **Backend (`familygrid-backend`)**
   ```powershell
   cd familygrid-backend
   gradle run
   ```
   Test: open `http://localhost:8080/api/health` in your browser.
   If PostgreSQL isn't running yet, the backend still starts cleanly with fallback starter data and reports `"database": "disconnected"`.

3. **Web Frontend (`familygrid-web`)**
   ```powershell
   cd familygrid-web
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`. Navigate between **Home**, **Members**, **Events**, and **Settings**.

4. **Mobile App (`familygrid-mobile`)**
   Once Flutter SDK is installed:
   ```powershell
   cd familygrid-mobile
   flutter create . --org com.familygrid --project-name familygrid_mobile
   flutter pub get
   flutter run
   ```

## Shared API Contract
- `GET /api/health` — backend + PostgreSQL connectivity
- `GET /api/members` — family member list
- `POST /api/members` — create a family member (writes to PostgreSQL)
- `GET /api/events` — family events list
