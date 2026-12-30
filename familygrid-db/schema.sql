-- FamilyGrid PostgreSQL Schema (Baby Steps v1)
-- Safe to run multiple times (idempotent).

CREATE TABLE IF NOT EXISTS family_members (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(60) NOT NULL DEFAULT 'Member',
    email VARCHAR(160) UNIQUE,
    birthday DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS family_events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    event_date TIMESTAMPTZ NOT NULL,
    location VARCHAR(160),
    created_by INTEGER REFERENCES family_members(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS family_messages (
    id SERIAL PRIMARY KEY,
    member_id INTEGER REFERENCES family_members(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_family_events_date ON family_events(event_date);
CREATE INDEX IF NOT EXISTS idx_family_messages_created ON family_messages(created_at DESC);
