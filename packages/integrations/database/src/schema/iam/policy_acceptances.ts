// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";
import { iamPolicyVersions } from "../iam/policy_versions";

export const iamPolicyAcceptances = iam
  .table(
    "policy_acceptances",
    {
      user_id: uuid("user_id").notNull(),
      policy_version_id: uuid("policy_version_id").notNull(),
      accepted_at: timestamp("accepted_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      acceptance_source: text("acceptance_source")
        .notNull()
        .default(sql.raw("'web'::text")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("policy_acceptances_insert_self", {
        as: "permissive",
        for: "insert",
        to: ["authenticated"],
        withCheck: sql.raw("(user_id = ( SELECT auth.uid() AS uid))"),
      }),
      pgPolicy("policy_acceptances_select_self_or_access_reader", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT exists(select 1 from iam.current_capabilities where capability_key='admin.access.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({
        name: "policy_acceptances_pkey",
        columns: [t["user_id"], t["policy_version_id"]],
      }),
      check(
        "policy_acceptances_source_check",
        sql.raw(
          "(acceptance_source = ANY (ARRAY['web'::text, 'native'::text, 'migration'::text, 'operator'::text]))",
        ),
      ),
      foreignKey({
        name: "policy_acceptances_policy_version_id_fkey",
        columns: [t["policy_version_id"]],
        foreignColumns: [iamPolicyVersions["id"]],
      })
        .onDelete("restrict")
        .onUpdate("no action"),
      index("policy_acceptances_policy_version_idx").using(
        "btree",
        t["policy_version_id"].asc().nullsLast(),
        t["user_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
