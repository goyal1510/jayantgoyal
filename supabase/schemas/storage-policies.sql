-- Application policies on provider-owned Storage objects; captured from the hosted catalog.
CREATE POLICY "Admin delete portfolio assets" ON storage."objects" AS PERMISSIVE FOR DELETE TO "authenticated" USING (((bucket_id = 'portfolio-assets'::text) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'portfolio.content.delete'::text))) AS has_capability)));

CREATE POLICY "Admin insert portfolio assets" ON storage."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'portfolio-assets'::text) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'portfolio.content.create'::text))) AS has_capability)));

CREATE POLICY "Admin update portfolio assets" ON storage."objects" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (((bucket_id = 'portfolio-assets'::text) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'portfolio.content.update'::text))) AS has_capability))) WITH CHECK (((bucket_id = 'portfolio-assets'::text) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'portfolio.content.update'::text))) AS has_capability)));

CREATE POLICY "Members can delete own Studio files" ON storage."objects" AS PERMISSIVE FOR DELETE TO "authenticated" USING (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'studio.files.delete'::text))) AS has_capability)));

CREATE POLICY "Members can read own Studio files" ON storage."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'studio.files.read'::text))) AS has_capability)));

CREATE POLICY "Members can update own Studio files" ON storage."objects" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'studio.files.update'::text))) AS has_capability))) WITH CHECK (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'studio.files.update'::text))) AS has_capability)));

CREATE POLICY "Members can upload own Studio files" ON storage."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'studio-files'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)) AND ( SELECT (EXISTS ( SELECT 1
           FROM iam.current_capabilities
          WHERE (current_capabilities.capability_key = 'studio.files.create'::text))) AS has_capability)));

CREATE POLICY "Public read portfolio assets" ON storage."objects" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING ((bucket_id = 'portfolio-assets'::text));

CREATE POLICY "Users can delete own profile avatars" ON storage."objects" AS PERMISSIVE FOR DELETE TO "authenticated" USING (((bucket_id = 'profile-avatars'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid))));

CREATE POLICY "Users can read own profile avatars" ON storage."objects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (((bucket_id = 'profile-avatars'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid))));

CREATE POLICY "Users can update own profile avatars" ON storage."objects" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (((bucket_id = 'profile-avatars'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid)))) WITH CHECK (((bucket_id = 'profile-avatars'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid))));

CREATE POLICY "Users can upload own profile avatars" ON storage."objects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((bucket_id = 'profile-avatars'::text) AND ((storage.foldername(name))[1] = ( SELECT (auth.uid())::text AS uid))));
