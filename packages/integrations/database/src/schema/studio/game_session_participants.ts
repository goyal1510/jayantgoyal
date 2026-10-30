import { uuidV7Default } from "../expressions";
// Maintained table DDL. SQL migrations own grants, triggers, helpers and auth references.
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  primaryKey,
  pgPolicy,
  text,
  timestamp,
  type PgTableExtraConfigValue,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { studio } from "../schemas";
import { studioGameSessions } from "../studio/game_sessions";

export const studioGameSessionParticipants = studio
  .table(
    "game_session_participants",
    {
      id: uuid("id").notNull().default(uuidV7Default),
      session_id: uuid("session_id").notNull(),
      user_id: uuid("user_id").notNull(),
      display_name: text("display_name").notNull(),
      seat: text("seat").notNull(),
      is_host: boolean("is_host").notNull().default(sql.raw("false")),
      joined_at: timestamp("joined_at", { withTimezone: true, mode: "string" })
        .notNull()
        .default(sql.raw("now()")),
      last_seen_at: timestamp("last_seen_at", {
        withTimezone: true,
        mode: "string",
      })
        .notNull()
        .default(sql.raw("now()")),
      left_at: timestamp("left_at", { withTimezone: true, mode: "string" }),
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
      pgPolicy("game_session_participants_transaction_select", {
        as: "permissive",
        for: "select",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'))",
        ),
      }),

      pgPolicy("game_session_participants_backend_select", {
        as: "permissive",
        for: "select",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text))",
        ),
      }),
      pgPolicy("game_session_participants_backend_insert", {
        as: "permissive",
        for: "insert",
        to: ["jg_studio"],
        withCheck: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text))",
        ),
      }),
      pgPolicy("game_session_participants_backend_update", {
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
      pgPolicy("game_session_participants_backend_delete", {
        as: "permissive",
        for: "delete",
        to: ["jg_studio"],
        using: sql.raw(
          "(select exists(select 1 from iam.current_capabilities where capability_key='studio.games.play'::text))",
        ),
      }),

      pgPolicy("game_participants_select_joined_session", {
        as: "permissive",
        for: "select",
        to: ["authenticated"],
        using: sql.raw(
          "(( SELECT exists(select 1 from iam.current_capabilities where capability_key='studio.games.read'::text) AS has_capability) AND ( SELECT exists(select 1 from iam.current_game_sessions where session_id=game_session_participants.session_id) AS is_active_game_participant))",
        ),
      }),
      primaryKey({
        name: "game_session_participants_pkey",
        columns: [t["id"]],
      }),
      unique("game_hub_session_participants_session_user_key").on(
        t.session_id,
        t.user_id,
      ),
      check(
        "game_hub_session_participants_display_name_check",
        sql.raw(
          "((char_length(display_name) >= 1) AND (char_length(display_name) <= 80))",
        ),
      ),
      check(
        "game_hub_session_participants_seat_check",
        sql.raw("(seat ~ '^[A-Z0-9_-]{1,16}$'::text)"),
      ),
      foreignKey({
        name: "game_hub_session_participants_session_id_fkey",
        columns: [t["session_id"]],
        foreignColumns: [studioGameSessions["id"]],
      })
        .onDelete("cascade")
        .onUpdate("no action"),
      uniqueIndex("game_hub_session_participants_active_seat_key")
        .using(
          "btree",
          t["session_id"].asc().nullsLast(),
          t["seat"].asc().nullsLast(),
        )
        .where(sql.raw("(left_at IS NULL)")),
      index("idx_game_hub_session_participants_session").using(
        "btree",
        t["session_id"].asc().nullsLast(),
      ),
      index("idx_game_hub_session_participants_user").using(
        "btree",
        t["user_id"].asc().nullsLast(),
      ),
    ],
  )
  .enableRLS();
