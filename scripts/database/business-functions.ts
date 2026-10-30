/** Business routines replaced by product transactions; security predicates stay in SQL. */
export const businessFunctions = [
  "portfolio.consume_contact_rate_limit",
  "portfolio.save_section_presentation",
  "portfolio.experience_total",
  "iam.set_admin_access",
  "iam.revoke_admin_access",
  "studio.create_directory_path",
  "studio.create_scratchpad_board",
  "studio.finance_backup",
  "studio.finance_overview",
  "studio.generate_storage_path",
  "studio.get_file_by_path",
  "studio.list_directory",
  "studio.record_game_action",
  "studio.restore_file",
  "studio.save_scratchpad_card",
  "studio.soft_delete_file",
  "studio.assert_file_actor",
] as const;

/** Disposable-test removal proves no application command depends on the old routines. */
export const removeBusinessFunctionsSql = `DO $$ DECLARE item record; BEGIN
  FOR item IN SELECT p.oid::regprocedure::text AS signature FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname||'.'||p.proname IN (${businessFunctions.map((n) => `'${n}'`).join(",")})
  LOOP EXECUTE 'DROP FUNCTION '||item.signature; END LOOP;
END $$;`;
