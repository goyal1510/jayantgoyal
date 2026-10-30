// Maintained table DDL. SQL migrations own policies, grants, triggers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  text,
  timestamp,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { portfolio } from "../schemas";

export const portfolioContactRateLimits = portfolio
  .table(
    "contact_rate_limits",
    {
      key_hash: text("key_hash").notNull(),
      attempts: integer("attempts").notNull().default(sql.raw("1")),
      reset_at: timestamp("reset_at", {
        withTimezone: true,
        mode: "string",
      }).notNull(),
      updated_at: timestamp("updated_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      primaryKey({
        name: "contact_rate_limits_pkey",
        columns: [t["key_hash"]],
      }),
      check(
        "contact_rate_limits_attempts_check",
        sql.raw("((attempts >= 1) AND (attempts <= 6))"),
      ),
      check(
        "contact_rate_limits_key_hash_check",
        sql.raw("(key_hash ~ '^[a-f0-9]{64}$'::text)"),
      ),
      index("contact_rate_limits_reset_at_idx").using(
        "btree",
        t["reset_at"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
