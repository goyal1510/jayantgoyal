import { sql } from "drizzle-orm";
import {
  check,
  pgPolicy,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";
import { iamProfiles } from "./profiles";
import { iamCapabilities } from "./capabilities";

/** Explicit user exceptions override role grants; product admission and ABAC still apply. */
export const iamUserPermissionOverrides = iam
  .table(
    "user_permission_overrides",
    {
      user_id: uuid("user_id")
        .notNull()
        .references(() => iamProfiles.user_id, { onDelete: "cascade" }),
      capability_key: text("capability_key")
        .notNull()
        .references(() => iamCapabilities.key, { onDelete: "restrict" }),
      effect: text("effect").notNull(),
      updated_at: timestamp("updated_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      primaryKey({ columns: [t.user_id, t.capability_key] }),
      check(
        "user_permission_overrides_effect_check",
        sql`effect in ('allow','deny')`,
      ),
      check(
        "user_permission_overrides_protected_check",
        sql`capability_key not like 'admin.access.%' and capability_key<>'admin.console.enter'`,
      ),
      pgPolicy("user_permission_overrides_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.read')`,
      }),
      pgPolicy("user_permission_overrides_manage", {
        for: "all",
        to: ["jg_admin"],
        using: sql`user_id<>(select auth.uid()) and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
        withCheck: sql`user_id<>(select auth.uid()) and exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
      }),
    ],
  )
  .enableRLS();
