-- FamilyGrid Starter Seed Data (v2 — Core Domain)
-- Safe to run multiple times (idempotent).

-- 1. Seed demo user (replace password_hash via bcrypt/argon2 in app auth!)
INSERT INTO users (email, password_hash, full_name)
VALUES (
    'alex@familygrid.local',
    '$2a$12$placeholderHashReplaceWithRealBcryptInAuthService00000',
    'Alex Rivera'
)
ON CONFLICT (email) DO NOTHING;

-- 2. Seed family members
INSERT INTO family_members (user_id, full_name, relationship, birth_date, email)
SELECT u.id, v.full_name, v.relationship, v.birth_date::date, v.email
FROM users u
CROSS JOIN (VALUES
    ('Alex Rivera', 'self', '1988-04-12', 'alex@familygrid.local'),
    ('Sam Rivera', 'spouse', '1990-09-23', 'sam@familygrid.local'),
    ('Maya Rivera', 'child', '2016-06-05', 'maya@familygrid.local')
) AS v(full_name, relationship, birth_date, email)
WHERE u.email = 'alex@familygrid.local'
ON CONFLICT (user_id, email) DO NOTHING;

-- 3. Seed brands
INSERT INTO brands (name, category, country_code, website_url)
VALUES
    ('Nike', 'sportswear', 'US', 'https://www.nike.com'),
    ('Uniqlo', 'apparel', 'JP', 'https://www.uniqlo.com'),
    ('Levis', 'apparel', 'US', 'https://www.levi.com'),
    ('Carter''s', 'kids', 'US', 'https://www.carters.com')
ON CONFLICT (name) DO NOTHING;

-- 4. Seed measurements
INSERT INTO measurements (family_member_id, category, measurement_type, value, unit, source, notes)
SELECT m.id, 'footwear', 'foot_length', 26.50, 'cm', 'manual', 'Measured wearing athletic socks'
FROM family_members m
WHERE m.email = 'alex@familygrid.local'
  AND NOT EXISTS (
      SELECT 1 FROM measurements x
      WHERE x.family_member_id = m.id AND x.measurement_type = 'foot_length'
  );

INSERT INTO measurements (family_member_id, category, measurement_type, value, unit, source, notes)
SELECT m.id, 'tops', 'chest', 96.00, 'cm', 'tailor', 'Comfortable regular fit'
FROM family_members m
WHERE m.email = 'sam@familygrid.local'
  AND NOT EXISTS (
      SELECT 1 FROM measurements x
      WHERE x.family_member_id = m.id AND x.measurement_type = 'chest'
  );

-- 5. Seed saved sizes
INSERT INTO sizes (family_member_id, brand_id, category, size_label, fit_preference, confidence, notes)
SELECT m.id, b.id, 'footwear', 'US 9', 'regular', 'verified', 'True to size'
FROM family_members m
JOIN brands b ON b.name = 'Nike'
WHERE m.email = 'alex@familygrid.local'
ON CONFLICT (family_member_id, brand_id, category) DO NOTHING;

INSERT INTO sizes (family_member_id, brand_id, category, size_label, fit_preference, confidence, notes)
SELECT m.id, b.id, 'tops', 'M', 'relaxed', 'verified', 'Prefers relaxed shoulder'
FROM family_members m
JOIN brands b ON b.name = 'Uniqlo'
WHERE m.email = 'sam@familygrid.local'
ON CONFLICT (family_member_id, brand_id, category) DO NOTHING;

-- 6. Seed purchases
INSERT INTO purchases (family_member_id, brand_id, item_name, category, size_label, price, currency, purchased_at, store_name, fit_rating, status)
SELECT m.id, b.id, 'Pegasus Running Shoes', 'footwear', 'US 9', 129.99, 'USD', CURRENT_DATE - 14, 'Nike Store', 5, 'kept'
FROM family_members m
JOIN brands b ON b.name = 'Nike'
WHERE m.email = 'alex@familygrid.local'
  AND NOT EXISTS (
      SELECT 1 FROM purchases p WHERE p.item_name = 'Pegasus Running Shoes' AND p.family_member_id = m.id
  );

-- 7. Seed notes
INSERT INTO notes (user_id, family_member_id, brand_id, title, content)
SELECT u.id, m.id, b.id, 'Nike running fit tip', 'Size up half a size only for narrow trail shoes.'
FROM users u
JOIN family_members m ON m.email = 'alex@familygrid.local'
JOIN brands b ON b.name = 'Nike'
WHERE u.email = 'alex@familygrid.local'
  AND NOT EXISTS (
      SELECT 1 FROM notes n WHERE n.title = 'Nike running fit tip'
  );
