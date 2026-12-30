# FamilyGrid Database (PostgreSQL)

Normalized PostgreSQL schema for **FamilyGrid** covering all 7 core domain tables:

| Table | Purpose | Key Relationships |
| :--- | :--- | :--- |
| `users` | Account owners | Root owner of `family_members` and `notes` |
| `family_members` | People in a user's family | `user_id` → `users(id)` (`ON DELETE CASCADE`) |
| `measurements` | Body / foot / fit measurements | `family_member_id` → `family_members(id)` (`ON DELETE CASCADE`) |
| `brands` | Clothing & footwear brands | Unique `name`, referenced by `sizes`, `purchases`, `notes` |
| `sizes` | Saved best-fitting size per member + brand + category | `family_member_id` → `family_members(id)`, `brand_id` → `brands(id)` |
| `purchases` | Purchase history & fit ratings | `family_member_id` → `family_members(id)`, `brand_id` → `brands(id)` |
| `notes` | Fit reminders & shopping notes | `user_id` → `users(id)`, optional `family_member_id`, `brand_id`, `purchase_id` |

All tables include:
- UUID primary keys (`gen_random_uuid()` via `pgcrypto`)
- Foreign key constraints, `UNIQUE` constraints, and `CHECK` constraints
- `created_at` and auto-updating `updated_at` timestamps (trigger `set_updated_at()`)
- Indexes for common queries

## Option A: Start with Docker (recommended)
```powershell
cd familygrid-db
Copy-Item .env.example .env
# Edit .env and set a strong POSTGRES_PASSWORD
docker compose up -d
```

## Option B: Run against local PostgreSQL with `psql`
```powershell
psql -U postgres -c "CREATE DATABASE familygrid;"
psql -U postgres -d familygrid -f schema.sql
psql -U postgres -d familygrid -f seed.sql
psql -U postgres -d familygrid -f verify.sql
```
