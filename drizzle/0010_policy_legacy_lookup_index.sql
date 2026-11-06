CREATE INDEX "policy_versions_legacy_policy_idx" ON "iam"."policy_versions" USING btree ("legacy_policy_version_id") WHERE legacy_policy_version_id IS NOT NULL;
