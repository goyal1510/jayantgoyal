ALTER TABLE "iam"."policy_versions" DROP CONSTRAINT "policy_versions_legacy_policy_fkey";

--> statement-breakpoint
DROP INDEX "iam"."policy_versions_legacy_policy_idx";
--> statement-breakpoint
ALTER TABLE "iam"."policy_versions" DROP COLUMN "legacy_policy_version_id";
--> statement-breakpoint
-- Reset policy records explicitly requested by the owner; keep only the current baseline.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM iam.products WHERE key='auth') AND (SELECT count(*) FROM iam.policy_versions WHERE product_key='auth' AND policy_key IN ('terms','privacy','cookies') AND version='2026-11-06.1') <> 3 THEN
    RAISE EXCEPTION 'Expected exactly three current baseline policies';
  END IF;
END $$;
--> statement-breakpoint
DELETE FROM iam.policy_acceptances a USING iam.policy_versions p
WHERE a.policy_version_id=p.id AND (
  (p.product_key='studio' AND p.policy_key='terms' AND p.version='2026-01-26') OR
  (p.product_key='auth' AND p.policy_key IN ('terms','privacy','cookies') AND p.version='2026-11-06')
);
--> statement-breakpoint
DELETE FROM iam.policy_versions WHERE
  (product_key='studio' AND policy_key='terms' AND version='2026-01-26') OR
  (product_key='auth' AND policy_key IN ('terms','privacy','cookies') AND version='2026-11-06');
--> statement-breakpoint
UPDATE iam.policy_versions SET content=replace(replace(content,
'These terms cover Jayant Goyal’s public sites and account services. The Studio service conditions below retain the substance of the original 26 January 2026 terms. Previously accepted versions remain available in the version history. New versions marked as requiring acceptance must be reviewed explicitly before continuing.',
'These terms cover Jayant Goyal’s public sites and account services. Versions marked as requiring acceptance must be reviewed explicitly before continuing.'),
'Earlier approvals remain part of your account history.','')
WHERE product_key='auth' AND policy_key='terms' AND version='2026-11-06.1';
