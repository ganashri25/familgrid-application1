-- Quick verification queries for FamilyGrid PostgreSQL Schema (v2)

SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'family_members', COUNT(*) FROM family_members
UNION ALL SELECT 'measurements', COUNT(*) FROM measurements
UNION ALL SELECT 'brands', COUNT(*) FROM brands
UNION ALL SELECT 'sizes', COUNT(*) FROM sizes
UNION ALL SELECT 'purchases', COUNT(*) FROM purchases
UNION ALL SELECT 'notes', COUNT(*) FROM notes;

-- Verify relationships across family_members, brands, and sizes
SELECT
    fm.full_name,
    b.name AS brand,
    s.category,
    s.size_label,
    s.fit_preference,
    s.confidence
FROM sizes s
JOIN family_members fm ON fm.id = s.family_member_id
JOIN brands b ON b.id = s.brand_id
ORDER BY fm.full_name, b.name;

-- Verify purchases joined with member and brand
SELECT
    fm.full_name,
    COALESCE(b.name, 'Unbranded') AS brand,
    p.item_name,
    p.size_label,
    p.price,
    p.currency,
    p.status
FROM purchases p
JOIN family_members fm ON fm.id = p.family_member_id
LEFT JOIN brands b ON b.id = p.brand_id
ORDER BY p.purchased_at DESC;
