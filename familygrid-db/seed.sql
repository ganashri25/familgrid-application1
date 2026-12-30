-- FamilyGrid Starter Seed Data
-- Safe to run multiple times.

INSERT INTO family_members (full_name, role, email, birthday)
VALUES
    ('Alex Rivera', 'Parent', 'alex@familygrid.local', '1988-04-12'),
    ('Sam Rivera', 'Parent', 'sam@familygrid.local', '1990-09-23'),
    ('Maya Rivera', 'Child', 'maya@familygrid.local', '2016-06-05')
ON CONFLICT (email) DO NOTHING;

INSERT INTO family_events (title, event_date, location, created_by, notes)
SELECT
    'Sunday Family Dinner',
    NOW() + INTERVAL '2 days',
    'Home',
    m.id,
    'Bring dessert and board games.'
FROM family_members m
WHERE m.email = 'alex@familygrid.local'
  AND NOT EXISTS (
      SELECT 1 FROM family_events WHERE title = 'Sunday Family Dinner'
  );

INSERT INTO family_messages (member_id, body)
SELECT m.id, 'Welcome to FamilyGrid!'
FROM family_members m
WHERE m.email = 'sam@familygrid.local'
  AND NOT EXISTS (
      SELECT 1 FROM family_messages WHERE body = 'Welcome to FamilyGrid!'
  );
