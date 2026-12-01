import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own policies, grants, triggers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  jsonb,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";
import { iamProducts } from "../iam/products";
import { iamWorkforces } from "../iam/workforces";

export const iamAccessAuditEvents = iam
  .table(
    "access_audit_events",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      actor_user_id: uuid("actor_user_id"),
      target_user_id: uuid("target_user_id"),
      product_key: text("product_key"),
      workforce_id: uuid("workforce_id"),
      action: text("action").notNull(),
      subject_type: text("subject_type").notNull(),
      subject_key: text("subject_key"),
      request_id: text("request_id"),
      source: text("source").notNull(),
      metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
      occurred_at: timestamp("occurred_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("access_audit_events_override_insert", {
        for: "insert",
        to: ["jg_admin"],
        withCheck: sql`actor_user_id=(select auth.uid()) and target_user_id<>(select auth.uid()) and source='admin_web' and subject_type='permission_override' and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
      }),
      pgPolicy("access_audit_events_control_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.read')`,
      }),
      pgPolicy("access_audit_events_control_insert", {
        for: "insert",
        to: ["jg_admin"],
        withCheck: sql`actor_user_id=(select auth.uid()) and source='admin_web' and target_user_id is null and subject_type in ('role','access_rule') and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
      }),
      pgPolicy("access_audit_events_transaction_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_admin"],
        withCheck: sql.raw(
          "product_key in ('admin','studio') and actor_user_id=(select auth.uid()) and target_user_id <> (select auth.uid()) and source='admin_web' and ((select exists(select 1 from iam.current_capabilities where capability_key='admin.users.create')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.update')) or (select exists(select 1 from iam.current_capabilities where capability_key='admin.users.delete')))",
        ),
      }),

      primaryKey({ name: "access_audit_events_pkey", columns: [t["id"]] }),
      check(
        "access_audit_events_action_check",
        sql.raw("(NULLIF(btrim(action), ''::text) IS NOT NULL)"),
      ),
      check(
        "access_audit_events_metadata_check",
        sql.raw("(jsonb_typeof(metadata) = 'object'::text)"),
      ),
      check(
        "access_audit_events_source_check",
        sql.raw(
          "(source = ANY (ARRAY['migration'::text, 'admin_web'::text, 'trusted_backend'::text, 'system'::text]))",
        ),
      ),
      check(
        "access_audit_events_subject_type_check",
        sql.raw("(NULLIF(btrim(subject_type), ''::text) IS NOT NULL)"),
      ),
      foreignKey({
        name: "access_audit_events_workforce_id_fkey",
        columns: [t["workforce_id"]],
        foreignColumns: [iamWorkforces["id"]],
      })
        .onDelete("set null")
        .onUpdate("no action"),
      foreignKey({
        name: "access_audit_events_product_key_fkey",
        columns: [t["product_key"]],
        foreignColumns: [iamProducts["key"]],
      })
        .onDelete("set null")
        .onUpdate("no action"),
      index("access_audit_events_actor_idx")
        .using(
          "btree",
          t["actor_user_id"].asc().nullsLast(),
          t["occurred_at"].desc().nullsFirst(),
        )
        .where(sql.raw("(actor_user_id IS NOT NULL)")),
      index("access_audit_events_occurred_at_idx").using(
        "btree",
        t["occurred_at"].desc().nullsFirst(),
      ),
      index("access_audit_events_product_idx")
        .using(
          "btree",
          t["product_key"].asc().nullsLast(),
          t["occurred_at"].desc().nullsFirst(),
        )
        .where(sql.raw("(product_key IS NOT NULL)")),
      index("access_audit_events_target_idx")
        .using(
          "btree",
          t["target_user_id"].asc().nullsLast(),
          t["occurred_at"].desc().nullsFirst(),
        )
        .where(sql.raw("(target_user_id IS NOT NULL)")),
      index("access_audit_events_workforce_idx")
        .using(
          "btree",
          t["workforce_id"].asc().nullsLast(),
          t["occurred_at"].desc().nullsFirst(),
        )
        .where(sql.raw("(workforce_id IS NOT NULL)")),
    ],
  )
  .enableRLS();
