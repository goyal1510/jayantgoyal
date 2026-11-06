ALTER TABLE "iam"."policy_versions" ADD COLUMN "legacy_policy_version_id" uuid;
--> statement-breakpoint
ALTER TABLE "iam"."policy_versions" ADD CONSTRAINT "policy_versions_legacy_policy_fkey" FOREIGN KEY ("legacy_policy_version_id") REFERENCES "iam"."policy_versions"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
UPDATE iam.policy_versions current_release SET legacy_policy_version_id=legacy.id
FROM iam.policy_versions legacy
WHERE current_release.product_key='auth' AND current_release.policy_key='terms' AND current_release.version='2026-11-06'
AND legacy.product_key='studio' AND legacy.policy_key='terms' AND legacy.version='2026-01-26';
