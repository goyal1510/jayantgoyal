import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  primaryKey,
  pgPolicy,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioGameSessionParticipants } from "../studio/game_session_participants";
import { studioGameSessions } from "../studio/game_sessions";

export const studioGameSessionMoves = studio
  .table(
    "game_session_moves",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      session_id: uuid("session_id").notNull(),
      participant_id: uuid("participant_id").notNull(),
      move_number: integer("move_number").notNull(),
      move_payload: jsonb("move_payload").notNull(),
      resulting_state: jsonb("resulting_state"),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("game_session_moves_transaction_select", {
        as: "permissive",
        for: "select",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))",
        ),
      }),

      pgPolicy("game_session_moves_transaction_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_studio"],
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))",
        ),
      }),

      pgPolicy("game_session_moves_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text))",
        ),
      }),

      pgPolicy("game_moves_select_participant", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "(( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text) AS has_capability) AND ( SELECT exists(select 1 from iam.current_game_sessions where session_id=game_session_moves.session_id) AS is_active_game_participant))",
        ),
      }),
      primaryKey({ name: "game_session_moves_pkey", columns: [t["id"]] }),
      unique("game_hub_session_moves_session_move_key").on(
        t.session_id,
        t.move_number,
      ),
      check(
        "game_hub_session_moves_move_number_check",
        sql.raw("(move_number > 0)"),
      ),
      check(
        "game_hub_session_moves_move_payload_check",
        sql.raw("(jsonb_typeof(move_payload) = 'object'::text)"),
      ),
      foreignKey({
        name: "game_hub_session_moves_participant_id_fkey",
        columns: [t["participant_id"]],
        foreignColumns: [studioGameSessionParticipants["id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      foreignKey({
        name: "game_hub_session_moves_session_id_fkey",
        columns: [t["session_id"]],
        foreignColumns: [studioGameSessions["id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      index("game_session_moves_participant_idx").using(
        "btree",
        t["participant_id"].asc().nullsLast(),
      ),
      index("idx_game_hub_session_moves_session_number").using(
        "btree",
        t["session_id"].asc().nullsLast(),
        t["move_number"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
