import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  foreignKey,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioFinanceAccounts } from "../studio/finance_accounts";
import { studioFinanceCategories } from "../studio/finance_categories";

export const studioFinanceTransactions = studio
  .table(
    "finance_transactions",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      kind: text("kind").notNull(),
      account_id: uuid("account_id").notNull(),
      destination_id: uuid("destination_id"),
      category_id: uuid("category_id"),
      amount_minor: bigint("amount_minor", { mode: "bigint" }).notNull(),
      occurred_on: date("occurred_on", { mode: "string" }).notNull(),
      note: text("note").notNull().default(sql.raw("''::text")),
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
      primaryKey({ name: "finance_transactions_pkey", columns: [t["id"]] }),
      check(
        "finance_transactions_amount_minor_check",
        sql.raw(
          "((amount_minor >= 1) AND (amount_minor <= '999999999999'::bigint))",
        ),
      ),
      check(
        "finance_transactions_check",
        sql.raw(
          "(((kind = 'transfer'::text) AND (destination_id IS NOT NULL) AND (destination_id <> account_id) AND (category_id IS NULL)) OR ((kind <> 'transfer'::text) AND (destination_id IS NULL) AND (category_id IS NOT NULL)))",
        ),
      ),
      check(
        "finance_transactions_kind_check",
        sql.raw(
          "(kind = ANY (ARRAY['expense'::text, 'income'::text, 'transfer'::text]))",
        ),
      ),
      check(
        "finance_transactions_note_check",
        sql.raw("(length(note) <= 2000)"),
      ),
      foreignKey({
        name: "finance_transactions_account_id_user_id_fkey",
        columns: [t["account_id"], t["user_id"]],
        foreignColumns: [
          studioFinanceAccounts["id"],
          studioFinanceAccounts["user_id"],
        ],
      })
        .onDelete("no action")
        .onUpdate("no action"),
      foreignKey({
        name: "finance_transactions_category_id_user_id_fkey",
        columns: [t["category_id"], t["user_id"]],
        foreignColumns: [
          studioFinanceCategories["id"],
          studioFinanceCategories["user_id"],
        ],
      })
        .onDelete("no action")
        .onUpdate("no action"),
      foreignKey({
        name: "finance_transactions_destination_id_user_id_fkey",
        columns: [t["destination_id"], t["user_id"]],
        foreignColumns: [
          studioFinanceAccounts["id"],
          studioFinanceAccounts["user_id"],
        ],
      })
        .onDelete("no action")
        .onUpdate("no action"),
      index("finance_transactions_account").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["account_id"].asc().nullsLast(),
      ),
      index("finance_transactions_destination")
        .using(
          "btree",
          t["user_id"].asc().nullsLast(),
          t["destination_id"].asc().nullsLast(),
        )
        .where(sql.raw("(destination_id IS NOT NULL)")),
      index("finance_transactions_month").using(
        "btree",
        t["user_id"].asc().nullsLast(),
        t["occurred_on"].desc().nullsFirst(),
        t["id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
