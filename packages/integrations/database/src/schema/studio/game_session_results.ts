import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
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
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioGameSessionParticipants } from "../studio/game_session_participants";
import { studioGameSessions } from "../studio/game_sessions";

export const studioGameSessionResults = studio
  .table(
    "game_session_results",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      session_id: uuid("session_id").notNull(),
      winner_participant_id: uuid("winner_participant_id"),
      outcome: text("outcome").notNull(),
      summary: jsonb("summary").notNull().default(sql.raw("'{}'::jsonb")),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("game_session_results_transaction_select", {
        as: "permissive",
        for: "select",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))",
        ),
      }),

      pgPolicy("game_session_results_transaction_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_studio"],
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))",
        ),
      }),
      pgPolicy("game_session_results_transaction_update", {
        as: "permissive",
        for: "update",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))",
        ),
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))",
        ),
      }),

      pgPolicy("game_session_results_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text))",
        ),
      }),

      pgPolicy("game_results_select_participant", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "(( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text) AS has_capability) AND ( SELECT exists(select 1 from iam.current_game_sessions where session_id=game_session_results.session_id) AS is_active_game_participant))",
        ),
      }),
      primaryKey({ name: "game_session_results_pkey", columns: [t["id"]] }),
      unique("game_hub_session_results_session_key").on(t.session_id),
      check(
        "game_hub_session_results_outcome_check",
        sql.raw(
          "(outcome = ANY (ARRAY['win'::text, 'draw'::text, 'abandoned'::text]))",
        ),
      ),
      foreignKey({
        name: "game_hub_session_results_session_id_fkey",
        columns: [t["session_id"]],
        foreignColumns: [studioGameSessions["id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "game_hub_session_results_winner_participant_id_fkey",
        columns: [t["winner_participant_id"]],
        foreignColumns: [studioGameSessionParticipants["id"]],
      })
        .onDelete("set null")
        .onUpdate("no action"),
      index("game_session_results_winner_idx")
        .using("btree", t["winner_participant_id"].asc().nullsLast())
        .where(sql.raw("(winner_participant_id IS NOT NULL)")),
    ],
  )
  .enableRLS();
