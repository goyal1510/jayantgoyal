-- Deploy all four application replacements before applying this contract migration.
-- Browser writes cannot bypass the validation now owned by Studio transactions.
REVOKE INSERT, UPDATE, DELETE ON studio.file_entries,
 studio.finance_accounts, studio.finance_categories, studio.finance_budgets,
 studio.finance_transactions, studio.finance_settings,
 studio.scratchpad_boards, studio.scratchpad_statuses,
 studio.scratchpad_entries, studio.scratchpad_tags,
 studio.scratchpad_card_tags, studio.scratchpad_links, studio.scratchpad_attachments
FROM authenticated;
--> statement-breakpoint
-- Include the provisioning trigger on auth.users; only application-owned routines qualify.
DO $retire$
DECLARE item record;
BEGIN
 FOR item IN
  SELECT t.tgname, ns.nspname AS table_schema, c.relname AS table_name
  FROM pg_trigger t JOIN pg_proc p ON p.oid=t.tgfoid
  JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace ns ON ns.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname IN ('foundation','iam','iam_private','studio','portfolio')
 LOOP
  EXECUTE format('DROP TRIGGER %I ON %I.%I',item.tgname,item.table_schema,item.table_name);
 END LOOP;
 FOR item IN
  SELECT p.oid::regprocedure AS signature
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname IN ('foundation','iam','iam_private','studio','portfolio')
   AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid='pg_proc'::regclass AND d.objid=p.oid AND d.deptype='e')
 LOOP
  -- RESTRICT is intentional: an unexpected policy/default dependency aborts everything.
  EXECUTE format('DROP FUNCTION %s RESTRICT',item.signature);
 END LOOP;
END;
$retire$;
--> statement-breakpoint
REVOKE USAGE ON SCHEMA iam_private FROM jg_studio;
--> statement-breakpoint
NOTIFY pgrst, 'reload schema';
