// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  foreignKey,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";
import { iamCapabilities } from "../iam/capabilities";
import { iamRoles } from "../iam/roles";

export const iamRoleCapabilities = iam
  .table(
    "role_capabilities",
    {
      role_key: text("role_key").notNull(),
      capability_key: text("capability_key").notNull(),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("role_capabilities_admin_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.read')`,
      }),
      pgPolicy("role_capabilities_admin_manage", {
        for: "all",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.roles r where r.key=role_key and not r.is_system) and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
        withCheck: sql`capability_key not like 'admin.access.%' and exists(select 1 from iam.roles r join iam.capabilities c on c.key=capability_key where r.key=role_key and not r.is_system and (c.product_key=r.product_key or (r.product_key='admin' and c.product_key='portfolio'))) and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
      }),
      pgPolicy("role_capabilities_select_authenticated", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw("true"),
      }),
      primaryKey({
        name: "role_capabilities_pkey",
        columns: [t["role_key"], t["capability_key"]],
      }),
      foreignKey({
        name: "role_capabilities_capability_key_fkey",
        columns: [t["capability_key"]],
        foreignColumns: [iamCapabilities["key"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "role_capabilities_role_key_fkey",
        columns: [t["role_key"]],
        foreignColumns: [iamRoles["key"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("role_capabilities_capability_role_idx").using(
        "btree",
        t["capability_key"].asc().nullsLast(),
        t["role_key"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
