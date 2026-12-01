import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgPolicy,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { iam } from "../schemas";
import { iamCapabilities } from "./capabilities";

/** Additional deny-by-default conditions on RBAC grants; never bypass resource ownership. */
export const iamAccessRules = iam
  .table(
    "access_rules",
    {
      id: uuid("id").primaryKey().defaultRandom(),
      name: text("name").notNull(),
      capability_key: text("capability_key")
        .notNull()
        .references(() => iamCapabilities.key, { onDelete: "restrict" }),
      condition: text("condition").notNull(),
      start_hour: integer("start_hour"),
      end_hour: integer("end_hour"),
      enabled: boolean("enabled").notNull().default(true),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .defaultNow(),
      updated_at: timestamp("updated_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .defaultNow(),
    },
    (t) => [
      check(
        "access_rules_name_check",
        sql`length(btrim(${t.name})) between 1 and 100`,
      ),
      check(
        "access_rules_capability_check",
        sql`${t.capability_key} not like 'admin.access.%' and ${t.capability_key} <> 'admin.console.enter'`,
      ),
      check(
        "access_rules_condition_check",
        sql`(${t.condition}='require_mfa' and ${t.start_hour} is null and ${t.end_hour} is null) or (${t.condition}='utc_hours' and ${t.start_hour} is not null and ${t.end_hour} is not null and ${t.start_hour}>=0 and ${t.start_hour}<${t.end_hour} and ${t.end_hour}<=24)`,
      ),
      index("access_rules_capability_idx")
        .on(t.capability_key)
        .where(sql`${t.enabled}`),
      pgPolicy("access_rules_read", {
        for: "select",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.read')`,
      }),
      pgPolicy("access_rules_manage", {
        for: "all",
        to: ["jg_admin"],
        using: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
        withCheck: sql`exists(select 1 from iam.current_capabilities where capability_key='admin.access.manage')`,
      }),
    ],
  )
  .enableRLS();
