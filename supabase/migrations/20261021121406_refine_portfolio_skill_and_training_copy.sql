-- Keep category prose complementary to the visible skill list rather than
-- repeating a mismatched inventory of languages and tools.
UPDATE portfolio.skill_categories
SET description = 'Database querying, with Java retained as a clearly labelled training subject.'
WHERE id = '44444444-4444-4444-4444-444444444444';

UPDATE portfolio.skill_categories
SET description = 'Data modelling, access control and integrations behind application workflows.'
WHERE id = '22222222-2222-2222-2222-222222222222';

UPDATE portfolio.skill_categories
SET description = 'Local development, automated quality checks, deployment and observation. Training-only and personal-project tools are labelled.'
WHERE id = '33333333-3333-3333-3333-333333333333';

-- The summary already identifies the internship and application as training.
-- Keep the bullet focused on the work rather than restating that qualification.
UPDATE portfolio.experience
SET bullets = ARRAY['Implemented search and pagination in the invoice management training application.']
WHERE id = '94417b8c-23f5-43d0-a298-8b7684f7e2a3';
