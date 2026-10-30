// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  primaryKey,
  pgPolicy,
  text,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioFinanceAccounts } from "../studio/finance_accounts";

export const studioFinanceSettings = studio
  .table(
    "finance_settings",
    {
      user_id: uuid("user_id").notNull(),
      currency: text("currency").notNull().default(sql.raw("'INR'::text")),
      show_decimals: boolean("show_decimals")
        .notNull()
        .default(sql.raw("true")),
      default_view: text("default_view")
        .notNull()
        .default(sql.raw("'records'::text")),
      date_format: text("date_format")
        .notNull()
        .default(sql.raw("'dd/mm/yyyy'::text")),
      default_account_id: uuid("default_account_id"),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("finance_create_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated", "jg_studio"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.create'::text) AS has_capability))",
        ),
      }),
      pgPolicy("finance_read_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.read'::text) AS has_capability))",
        ),
      }),
      pgPolicy("finance_update_owned", {
        as: "permissive",
        for: "update",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))",
        ),
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.update'::text) AS has_capability))",
        ),
      }),
      primaryKey({ name: "finance_settings_pkey", columns: [t["user_id"]] }),
      check(
        "finance_settings_currency_check",
        sql.raw(
          "(currency = ANY (ARRAY['INR'::text, 'USD'::text, 'EUR'::text, 'GBP'::text, 'JPY'::text, 'AUD'::text, 'CAD'::text]))",
        ),
      ),
      check(
        "finance_settings_date_format_check",
        sql.raw(
          "(date_format = ANY (ARRAY['dd/mm/yyyy'::text, 'yyyy-mm-dd'::text]))",
        ),
      ),
      check(
        "finance_settings_default_view_check",
        sql.raw(
          "(default_view = ANY (ARRAY['records'::text, 'accounts'::text, 'categories'::text, 'budgets'::text, 'analysis'::text]))",
        ),
      ),
      foreignKey({
        name: "finance_settings_default_account_id_user_id_fkey",
        columns: [t["default_account_id"], t["user_id"]],
        foreignColumns: [
          studioFinanceAccounts["id"],
          studioFinanceAccounts["user_id"],
        ],
      })
        .onDelete("no action")
        .onUpdate("no action"),
    ],
  )
  .enableRLS();
