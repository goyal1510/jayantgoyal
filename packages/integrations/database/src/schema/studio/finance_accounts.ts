import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";

export const studioFinanceAccounts = studio
  .table(
    "finance_accounts",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      name: text("name").notNull(),
      kind: text("kind").notNull(),
      icon: text("icon").notNull().default(sql.raw("'wallet'::text")),
      color: text("color").notNull().default(sql.raw("'sage'::text")),
      opening_minor: bigint("opening_minor", { mode: "bigint" })
        .notNull()
        .default(sql.raw("0")),
      archived: boolean("archived").notNull().default(sql.raw("false")),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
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
      pgPolicy("finance_delete_owned", {
        as: "permissive",
        for: "delete",
        to: ["authenticated", "jg_studio"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.finance.delete'::text) AS has_capability))",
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
      primaryKey({ name: "finance_accounts_pkey", columns: [t["id"]] }),
      unique("finance_accounts_id_user_id_key").on(t.id, t.user_id),
      check(
        "finance_accounts_kind_check",
        sql.raw(
          "(kind = ANY (ARRAY['bank'::text, 'cash'::text, 'wallet'::text, 'savings'::text, 'credit'::text]))",
        ),
      ),
      check(
        "finance_accounts_name_check",
        sql.raw(
          "((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 120))",
        ),
      ),
      check(
        "finance_accounts_opening_minor_check",
        sql.raw("(abs(opening_minor) <= '999999999999'::bigint)"),
      ),
      index("finance_account_owner_order").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["created_at"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
