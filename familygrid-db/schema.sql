-- FamilyGrid PostgreSQL Schema (v2 — Core Domain)
-- Covers: users, family_members, measurements, brands, sizes, purchases, notes
-- (plus family_events for starter compatibility)
-- Safe to run multiple times (idempotent).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Automatically keep updated_at current on every UPDATE
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Users (account owners)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(120) NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Family Members (people managed under a user account)
CREATE TABLE IF NOT EXISTS family_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(120) NOT NULL CHECK (char_length(trim(full_name)) >= 1),
    relationship VARCHAR(40) NOT NULL DEFAULT 'member'
        CHECK (relationship IN ('self', 'spouse', 'partner', 'child', 'parent', 'sibling', 'grandparent', 'other', 'member')),
    gender VARCHAR(32),
    birth_date DATE CHECK (birth_date IS NULL OR birth_date <= CURRENT_DATE),
    email VARCHAR(160),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_family_members_user_email UNIQUE (user_id, email)
);

-- 3. Measurements (body / foot / fit measurements for a family member)
CREATE TABLE IF NOT EXISTS measurements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_member_id UUID NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
    category VARCHAR(40) NOT NULL
        CHECK (category IN ('tops', 'bottoms', 'footwear', 'outerwear', 'dresses', 'accessories', 'general')),
    measurement_type VARCHAR(60) NOT NULL CHECK (char_length(trim(measurement_type)) >= 1),
    value NUMERIC(6, 2) NOT NULL CHECK (value > 0),
    unit VARCHAR(10) NOT NULL
        CHECK (unit IN ('cm', 'in', 'kg', 'lb', 'mm')),
    measured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    source VARCHAR(40) NOT NULL DEFAULT 'manual'
        CHECK (source IN ('manual', 'tailor', 'store', 'estimated')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Brands (clothing / footwear brands)
CREATE TABLE IF NOT EXISTS brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(120) NOT NULL UNIQUE CHECK (char_length(trim(name)) >= 1),
    category VARCHAR(40) NOT NULL DEFAULT 'general'
        CHECK (category IN ('apparel', 'footwear', 'sportswear', 'kids', 'luxury', 'general')),
    country_code CHAR(2) CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),
    website_url VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Sizes (known best-fitting size per member + brand + category)
CREATE TABLE IF NOT EXISTS sizes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_member_id UUID NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
    brand_id UUID NOT NULL REFERENCES brands(id) ON DELETE RESTRICT,
    category VARCHAR(40) NOT NULL
        CHECK (category IN ('tops', 'bottoms', 'footwear', 'outerwear', 'dresses', 'accessories')),
    size_label VARCHAR(40) NOT NULL CHECK (char_length(trim(size_label)) >= 1),
    fit_preference VARCHAR(20) NOT NULL DEFAULT 'regular'
        CHECK (fit_preference IN ('slim', 'regular', 'relaxed', 'oversized')),
    confidence VARCHAR(20) NOT NULL DEFAULT 'verified'
        CHECK (confidence IN ('estimated', 'tried_on', 'verified')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_sizes_member_brand_category UNIQUE (family_member_id, brand_id, category)
);

-- 6. Purchases (history of items bought for a family member)
CREATE TABLE IF NOT EXISTS purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_member_id UUID NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
    brand_id UUID REFERENCES brands(id) ON DELETE SET NULL,
    item_name VARCHAR(160) NOT NULL CHECK (char_length(trim(item_name)) >= 1),
    category VARCHAR(40) NOT NULL
        CHECK (category IN ('tops', 'bottoms', 'footwear', 'outerwear', 'dresses', 'accessories', 'other')),
    size_label VARCHAR(40),
    price NUMERIC(10, 2) CHECK (price IS NULL OR price >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'USD' CHECK (currency ~ '^[A-Z]{3}$'),
    purchased_at DATE NOT NULL DEFAULT CURRENT_DATE,
    store_name VARCHAR(120),
    fit_rating SMALLINT CHECK (fit_rating IS NULL OR fit_rating BETWEEN 1 AND 5),
    status VARCHAR(20) NOT NULL DEFAULT 'kept'
        CHECK (status IN ('ordered', 'kept', 'returned', 'exchanged', 'gifted')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe upgrade for existing databases missing purchases.notes
ALTER TABLE purchases ADD COLUMN IF NOT EXISTS notes TEXT;

-- 7. Notes (fit reminders, preferences, linked to user & optional entities)
CREATE TABLE IF NOT EXISTS notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    family_member_id UUID REFERENCES family_members(id) ON DELETE CASCADE,
    brand_id UUID REFERENCES brands(id) ON DELETE SET NULL,
    purchase_id UUID REFERENCES purchases(id) ON DELETE SET NULL,
    title VARCHAR(160),
    content TEXT NOT NULL CHECK (char_length(trim(content)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Password Reset Tokens (stores SHA-256 hash of single-use reset token)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Revoked JWT Tokens (server-side logout blacklist by token jti)
CREATE TABLE IF NOT EXISTS revoked_tokens (
    jti VARCHAR(64) PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common lookup paths
CREATE INDEX IF NOT EXISTS idx_password_reset_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_expires ON password_reset_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires ON revoked_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON family_members(user_id);
CREATE INDEX IF NOT EXISTS idx_measurements_member_id ON measurements(family_member_id);
CREATE INDEX IF NOT EXISTS idx_measurements_category ON measurements(category);
CREATE INDEX IF NOT EXISTS idx_sizes_member_id ON sizes(family_member_id);
CREATE INDEX IF NOT EXISTS idx_sizes_brand_id ON sizes(brand_id);
CREATE INDEX IF NOT EXISTS idx_purchases_member_id ON purchases(family_member_id);
CREATE INDEX IF NOT EXISTS idx_purchases_brand_id ON purchases(brand_id);
CREATE INDEX IF NOT EXISTS idx_purchases_date ON purchases(purchased_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_member_id ON notes(family_member_id);
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);

-- Attach updated_at triggers (idempotent drop + create)
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'users',
        'family_members',
        'measurements',
        'brands',
        'sizes',
        'purchases',
        'notes'
    ] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I', tbl, tbl);
        EXECUTE format(
            'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
            tbl, tbl
        );
    END LOOP;
END $$;
