-- Run after the Blog application deployment is healthy.
BEGIN;
DROP VIEW portfolio.writing_posts;
DELETE FROM portfolio.section_content WHERE section_key='writing';
ALTER TABLE portfolio.nav_items DROP CONSTRAINT nav_items_section_id_check;
ALTER TABLE portfolio.section_content DROP CONSTRAINT section_content_section_key_check;
ALTER TABLE portfolio.nav_items ADD CONSTRAINT nav_items_section_id_check
  CHECK (section_id = ANY (ARRAY['hero','home','about','skills','education','experience','credentials','github_activity','analytics','work','contact','blog','article','resume','studio','case-studies','engineering']));
ALTER TABLE portfolio.section_content ADD CONSTRAINT section_content_section_key_check
  CHECK (section_key = ANY (ARRAY['hero','home','about','skills','education','experience','credentials','github_activity','analytics','work','contact','blog','article','resume','studio','case-studies','engineering']));
NOTIFY pgrst, 'reload schema';
COMMIT;
