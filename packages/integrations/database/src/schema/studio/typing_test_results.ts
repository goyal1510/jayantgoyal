import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  numeric,
  primaryKey,
  pgPolicy,
  timestamp,
  type PgTableExtraConfigValue,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";

export const studioTypingTestResults = studio
  .table(
    "typing_test_results",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      user_id: uuid("user_id").notNull(),
      wpm: integer("wpm").notNull(),
      accuracy: numeric("accuracy", { precision: 5, scale: 2 }).notNull(),
      duration_seconds: integer("duration_seconds").notNull(),
      total_characters: integer("total_characters").notNull(),
      correct_characters: integer("correct_characters").notNull(),
      text_length: integer("text_length").notNull(),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("typing_results_insert_owned", {
        as: "permissive",
        for: "insert",
        to: ["authenticated"],
        withCheck: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.typing.create'::text) AS has_capability))",
        ),
      }),
      pgPolicy("typing_results_select_owned", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.typing.read'::text) AS has_capability))",
        ),
      }),
      primaryKey({ name: "typing_test_results_pkey", columns: [t["id"]] }),
      check(
        "typing_test_results_metrics_check",
        sql.raw(
          "((wpm >= 0) AND ((accuracy >= (0)::numeric) AND (accuracy <= (100)::numeric)) AND (duration_seconds > 0) AND (total_characters >= 0) AND ((correct_characters >= 0) AND (correct_characters <= total_characters)) AND (text_length >= 0))",
        ),
      ),
      index("idx_gh_typing_created_at").using(
        "btree",
        t["created_at"].desc().nullsFirst(),
      ),
      index("idx_gh_typing_user_id").using(
        "btree",
        t["user_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
