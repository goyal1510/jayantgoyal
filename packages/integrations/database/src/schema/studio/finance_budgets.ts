import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  foreignKey,
  primaryKey,
  pgPolicy,
  text,
  type PgTableExtraConfigValue,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioFinanceCategories } from "../studio/finance_categories";

export const studioFinanceBudgets = studio
  .table(
    "finance_budgets",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      month: date("month", { mode: "string" }).notNull(),
      kind: text("kind").notNull(),
      category_id: uuid("category_id"),
      amount_minor: bigint("amount_minor", { mode: "bigint" }).notNull(),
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
      primaryKey({ name: "finance_budgets_pkey", columns: [t["id"]] }),
      check(
        "finance_budgets_amount_minor_check",
        sql.raw(
          "((amount_minor >= 1) AND (amount_minor <= '999999999999'::bigint))",
        ),
      ),
      check(
        "finance_budgets_kind_check",
        sql.raw("(kind = ANY (ARRAY['expense'::text, 'income'::text]))"),
      ),
      check(
        "finance_budgets_month_check",
        sql.raw("(EXTRACT(day FROM month) = (1)::numeric)"),
      ),
      foreignKey({
        name: "finance_budgets_category_id_user_id_fkey",
        columns: [t["category_id"], t["user_id"]],
        foreignColumns: [
          studioFinanceCategories["id"],
          studioFinanceCategories["user_id"],
        ],
      })
        .onDelete("no action")
        .onUpdate("no action"),
      uniqueIndex("finance_budget_category")
        .using(
          "btree",
          t["user_id"].asc().nullsLast(),
          t["month"].asc().nullsLast(),
          t["kind"].asc().nullsLast(),
          t["category_id"].asc().nullsLast(),
        )
        .where(sql.raw("(category_id IS NOT NULL)")),
      uniqueIndex("finance_budget_overall")
        .using(
          "btree",
          t["user_id"].asc().nullsLast(),
          t["month"].asc().nullsLast(),
          t["kind"].asc().nullsLast(),
        )
        .where(sql.raw("(category_id IS NULL)")),
    ],
  )
  .enableRLS();
