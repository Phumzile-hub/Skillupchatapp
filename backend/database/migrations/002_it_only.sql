-- Skill Up Chat is for IT skills only.
-- Adds the IT categories, moves IT skills from old category names into them,
-- and removes every other category with its skills. Safe to run more than once.

BEGIN;

INSERT INTO skill_categories (category_name) VALUES
  ('Programming'), ('Web Development'), ('Mobile Development'), ('Data & AI'), ('Databases'),
  ('Cybersecurity'), ('Cloud & DevOps'), ('Networking'), ('UI/UX Design'), ('IT Support')
ON CONFLICT DO NOTHING;

-- Old names that were IT: move their skills (unless the same skill already exists there).
WITH moves(old_name, new_name) AS (VALUES ('IT', 'Programming'), ('Technology', 'IT Support'))
UPDATE skills s SET category_id = target.category_id
FROM moves
JOIN skill_categories old ON old.category_name = moves.old_name
JOIN skill_categories target ON target.category_name = moves.new_name
WHERE s.category_id = old.category_id
  AND NOT EXISTS (SELECT 1 FROM skills x WHERE x.category_id = target.category_id AND LOWER(x.skill_name) = LOWER(s.skill_name));

-- Remove everything that is not an IT category.
CREATE TEMP TABLE non_it_categories ON COMMIT DROP AS
  SELECT category_id FROM skill_categories
  WHERE category_name NOT IN ('Programming', 'Web Development', 'Mobile Development', 'Data & AI', 'Databases',
                              'Cybersecurity', 'Cloud & DevOps', 'Networking', 'UI/UX Design', 'IT Support');
DELETE FROM user_skills WHERE skill_id IN (SELECT skill_id FROM skills WHERE category_id IN (SELECT category_id FROM non_it_categories));
DELETE FROM skills WHERE category_id IN (SELECT category_id FROM non_it_categories);
DELETE FROM skill_categories WHERE category_id IN (SELECT category_id FROM non_it_categories);

COMMIT;
