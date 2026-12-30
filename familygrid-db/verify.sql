-- Quick verification queries for FamilyGrid DB

SELECT 'family_members' AS table_name, COUNT(*) AS row_count FROM family_members
UNION ALL
SELECT 'family_events', COUNT(*) FROM family_events
UNION ALL
SELECT 'family_messages', COUNT(*) FROM family_messages;

SELECT id, full_name, role, email FROM family_members ORDER BY id;
SELECT id, title, event_date, location FROM family_events ORDER BY event_date;
