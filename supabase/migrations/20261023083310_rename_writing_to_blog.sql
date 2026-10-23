BEGIN;
-- Preserve post IDs, slugs, content, grants and RLS while adopting Blog terminology.
ALTER TABLE portfolio.writing_posts RENAME TO blog_posts;
ALTER TABLE portfolio.linkedin_posts RENAME COLUMN writing_slug TO blog_slug;
ALTER TABLE portfolio.linkedin_posts RENAME CONSTRAINT linkedin_posts_writing_slug_check TO linkedin_posts_blog_slug_check;
ALTER TABLE portfolio.blog_posts RENAME CONSTRAINT writing_posts_published_at_check TO blog_posts_published_at_check;
ALTER TABLE portfolio.blog_posts RENAME CONSTRAINT writing_posts_published_content_check TO blog_posts_published_content_check;
ALTER TABLE portfolio.blog_posts RENAME CONSTRAINT writing_posts_required_fields_nonblank_check TO blog_posts_required_fields_nonblank_check;
ALTER TABLE portfolio.blog_posts RENAME CONSTRAINT writing_posts_slug_format_check TO blog_posts_slug_format_check;
ALTER TABLE portfolio.blog_posts RENAME CONSTRAINT writing_posts_tags_items_check TO blog_posts_tags_items_check;
ALTER TABLE portfolio.blog_posts RENAME CONSTRAINT writing_posts_pkey TO blog_posts_pkey;
ALTER TABLE portfolio.blog_posts RENAME CONSTRAINT writing_posts_slug_key TO blog_posts_slug_key;
ALTER INDEX portfolio.idx_writing_published RENAME TO idx_blog_published;
ALTER TRIGGER update_writing_posts_updated_at ON portfolio.blog_posts RENAME TO update_blog_posts_updated_at;
ALTER POLICY "Admin writing create" ON portfolio.blog_posts RENAME TO "Admin blog create";
ALTER POLICY "Admin writing delete" ON portfolio.blog_posts RENAME TO "Admin blog delete";
ALTER POLICY "Admin writing read" ON portfolio.blog_posts RENAME TO "Admin blog read";
ALTER POLICY "Admin writing update" ON portfolio.blog_posts RENAME TO "Admin blog update";
ALTER POLICY "Anyone can read published writing" ON portfolio.blog_posts RENAME TO "Anyone can read published blog";

-- Replace the section enum values atomically with their CMS data.
ALTER TABLE portfolio.nav_items DROP CONSTRAINT nav_items_section_id_check;
ALTER TABLE portfolio.section_content DROP CONSTRAINT section_content_section_key_check;
UPDATE portfolio.section_content SET section_key='blog' WHERE section_key='writing';
UPDATE portfolio.nav_items SET label='Blog' WHERE section_id='blog';
ALTER TABLE portfolio.nav_items ADD CONSTRAINT nav_items_section_id_check CHECK (section_id = ANY (ARRAY['hero','home','about','skills','education','experience','credentials','github_activity','analytics','work','contact','blog','writing','article','resume','studio','case-studies','engineering']));
ALTER TABLE portfolio.section_content ADD CONSTRAINT section_content_section_key_check CHECK (section_key = ANY (ARRAY['hero','home','about','skills','education','experience','credentials','github_activity','analytics','work','contact','blog','writing','article','resume','studio','case-studies','engineering']));

-- Presentation labels and stored article URLs follow the canonical route.
UPDATE portfolio.section_content
SET eyebrow=replace(eyebrow,'Writing','Blog'),
    headline=replace(headline,'Writing','Blog'),
    accent=replace(accent,'Writing','Blog'),
    description=replace(replace(description,'Writing','Blog'),'writing','blog'),
    supporting_text=CASE WHEN section_key='blog' THEN 'New blog posts will appear here after they are published.' ELSE supporting_text END,
    labels=replace(replace(labels::text,'Writing','Blog'),'/writing','/blog')::jsonb
WHERE section_key IN ('blog','article');
UPDATE portfolio.linkedin_posts
SET article_url=replace(article_url,'https://jayantgoyal.com/writing/','https://jayantgoyal.com/blog/')
WHERE article_url LIKE 'https://jayantgoyal.com/writing/%';
-- Keep the previous deployment readable during the coordinated app rollout.
-- A follow-up migration removes these once the Blog deployment is healthy.
CREATE VIEW portfolio.writing_posts WITH (security_invoker=true) AS
SELECT * FROM portfolio.blog_posts;
GRANT SELECT ON portfolio.writing_posts TO anon;
GRANT ALL ON portfolio.writing_posts TO authenticated, service_role;
INSERT INTO portfolio.section_content
  (section_key,eyebrow,headline,accent,description,supporting_text,is_visible,labels)
SELECT 'writing','Writing',headline,accent,description,supporting_text,is_visible,labels
FROM portfolio.section_content WHERE section_key='blog';
NOTIFY pgrst, 'reload schema';

COMMIT;
