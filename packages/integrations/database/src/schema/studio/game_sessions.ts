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
  smallint,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { studio, studioGameSessionStatus } from "../schemas";
import { studioGameSessionParticipants } from "../studio/game_session_participants";

export const studioGameSessions = studio
  .table(
    "game_sessions",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      room_code: text("room_code").notNull(),
      game_slug: text("game_slug").notNull(),
      status: studioGameSessionStatus("status")
        .notNull()
        .default(sql.raw("'waiting'::studio.game_session_status")),
      max_players: smallint("max_players").notNull().default(sql.raw("2")),
      created_by: uuid("created_by").notNull(),
      current_turn_participant_id: uuid("current_turn_participant_id"),
      winner_participant_id: uuid("winner_participant_id"),
      settings: jsonb("settings").notNull().default(sql.raw("'{}'::jsonb")),
      state: jsonb("state").notNull().default(sql.raw("'{}'::jsonb")),
      started_at: timestamp("started_at", {
        withTimezone: true,
        mode: "string",
      }),
      completed_at: timestamp("completed_at", {
        withTimezone: true,
        mode: "string",
      }),
      expires_at: timestamp("expires_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("(now() + '24:00:00'::interval)")),
      created_at: timestamp("created_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      updated_at: timestamp("updated_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()"))
        .$onUpdateFn(() => sql`now()`),
    },
    (t): PgTableExtraConfigValue[] => [
      pgPolicy("game_sessions_transaction_select", {
        as: "permissive",
        for: "select",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))",
        ),
      }),

      pgPolicy("game_sessions_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text))",
        ),
      }),
      pgPolicy("game_sessions_backend_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_studio"],
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text))",
        ),
      }),
      pgPolicy("game_sessions_backend_update", {
        as: "permissive",
        for: "update",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text))",
        ),
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text))",
        ),
      }),
      pgPolicy("game_sessions_backend_delete", {
        as: "permissive",
        for: "delete",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text))",
        ),
      }),

      pgPolicy("game_sessions_select_accessible", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "(( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text) AS has_capability) AND ((created_by = ( SELECT auth.uid() AS uid)) OR (status = 'waiting'::studio.game_session_status) OR ( SELECT exists(select 1 from iam.current_game_sessions where session_id=game_sessions.id) AS is_active_game_participant)))",
        ),
      }),
      primaryKey({ name: "game_sessions_pkey", columns: [t["id"]] }),
      unique("game_hub_sessions_room_code_key").on(t.room_code),
      check(
        "game_hub_sessions_game_slug_check",
        sql.raw(
          "(game_slug = ANY (ARRAY['rock-paper-scissors'::text, 'tic-tac-toe'::text, 'dare-x'::text, 'connect-four'::text, 'memory-match'::text, 'wordle'::text, 'typing-speed'::text, 'chess'::text, 'ludo'::text]))",
        ),
      ),
      check(
        "game_hub_sessions_max_players_check",
        sql.raw("((max_players >= 1) AND (max_players <= 8))"),
      ),
      check(
        "game_hub_sessions_room_code_check",
        sql.raw("(room_code ~ '^[A-Z0-9]{6,10}$'::text)"),
      ),
      foreignKey({
        name: "game_hub_sessions_current_turn_participant_id_fkey",
        columns: [t["current_turn_participant_id"]],
        foreignColumns: [studioGameSessionParticipants["id"]],
      })
        .onDelete("set null")
        .onUpdate("no action"),
      foreignKey({
        name: "game_hub_sessions_winner_participant_id_fkey",
        columns: [t["winner_participant_id"]],
        foreignColumns: [studioGameSessionParticipants["id"]],
      })
        .onDelete("set null")
        .onUpdate("no action"),
      index("game_sessions_current_turn_idx")
        .using("btree", t["current_turn_participant_id"].asc().nullsLast())
        .where(sql.raw("(current_turn_participant_id IS NOT NULL)")),
      index("game_sessions_winner_idx")
        .using("btree", t["winner_participant_id"].asc().nullsLast())
        .where(sql.raw("(winner_participant_id IS NOT NULL)")),
      index("idx_game_hub_sessions_created_by").using(
        "btree",
        t["created_by"].asc().nullsLast(),
      ),
      index("idx_game_hub_sessions_room_code").using(
        "btree",
        t["room_code"].asc().nullsLast(),
      ),
      index("idx_game_hub_sessions_status_expires").using(
        "btree",
        t["status"].asc().nullsLast(),
        t["expires_at"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
