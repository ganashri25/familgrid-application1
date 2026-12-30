# FamilyGrid Database (PostgreSQL)

Starter PostgreSQL schema, seed data, and Docker setup for FamilyGrid.

## Files
- `schema.sql` — creates `family_members`, `family_events`, and `family_messages`
- `seed.sql` — inserts starter family data
- `verify.sql` — checks row counts and sample data
- `docker-compose.yml` — local PostgreSQL 16 container
- `.env.example` — default connection variables

## Option A: Start with Docker (recommended)
```powershell
cd familygrid-db
docker compose up -d
```
Postgres will automatically run `schema.sql` and `seed.sql` on first startup.

## Option B: Use an existing local PostgreSQL install
```powershell
psql -U postgres -c "CREATE DATABASE familygrid;"
psql -U postgres -d familygrid -f schema.sql
psql -U postgres -d familygrid -f seed.sql
psql -U postgres -d familygrid -f verify.sql
```
