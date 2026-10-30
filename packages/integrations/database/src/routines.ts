import { sql } from "drizzle-orm";
import type { DatabaseTransaction } from "./rls";

/** Reviewed SQL functions retain their atomicity, grants and resource checks. */
const applicationRoutines = {
  "iam.has_capability": {
    args: {
      p_capability_key: '"text"',
    },
    rows: false,
  },
  "iam.has_product_access": {
    args: {
      p_product_key: '"text"',
    },
    rows: false,
  },
  "iam.list_my_capabilities": {
    args: {},
    rows: true,
  },
  "iam.revoke_admin_access": {
    args: {
      p_actor_user_id: '"uuid"',
      p_target_user_id: '"uuid"',
    },
    rows: false,
  },
  "iam.set_admin_access": {
    args: {
      p_actor_user_id: '"uuid"',
      p_target_user_id: '"uuid"',
      p_role_key: '"text"',
    },
    rows: false,
  },
  "studio.create_directory_path": {
    args: {
      p_user_id: '"uuid"',
      p_directory_path: '"text"',
    },
    rows: false,
  },
  "studio.create_scratchpad_board": {
    args: {
      p_name: '"text"',
    },
    rows: false,
  },
  "studio.finance_backup": {
    args: {},
    rows: false,
  },
  "studio.generate_storage_path": {
    args: {
      p_user_id: '"uuid"',
      p_file_name: '"text"',
    },
    rows: false,
  },
  "studio.get_file_by_path": {
    args: {
      p_user_id: '"uuid"',
      p_file_path: '"text"',
    },
    rows: true,
  },
  "studio.list_directory": {
    args: {
      p_user_id: '"uuid"',
      p_directory_path: '"text"',
    },
    rows: true,
  },
  "studio.record_game_action": {
    args: {
      p_actor_user_id: '"uuid"',
      p_session_id: '"uuid"',
      p_participant_id: '"uuid"',
      p_move_number: "integer",
      p_move_payload: '"jsonb"',
      p_resulting_state: '"jsonb"',
      p_next_turn_participant_id: '"uuid"',
      p_winner_participant_id: '"uuid"',
      p_session_status: '"studio"."game_session_status"',
      p_completed_at: "timestamp with time zone",
      p_result_outcome: '"text"',
      p_result_winner_participant_id: '"uuid"',
      p_result_summary: '"jsonb"',
    },
    rows: false,
  },
  "studio.restore_file": {
    args: {
      p_file_id: '"uuid"',
    },
    rows: false,
  },
  "studio.save_scratchpad_card": {
    args: {
      p_id: '"uuid"',
      p_board_id: '"uuid"',
      p_status_id: '"uuid"',
      p_title: '"text"',
      p_content: '"text"',
      p_entry_type: '"text"',
      p_language: '"text"',
      p_position: "integer",
      p_expected: "timestamp with time zone",
      p_links: '"jsonb"',
      p_files: '"uuid"[]',
      p_tags: '"uuid"[]',
      p_due_date: '"date"',
      p_due_time: "time without time zone",
      p_due_timezone: '"text"',
    },
    rows: false,
  },
  "studio.soft_delete_file": {
    args: {
      p_file_id: '"uuid"',
      p_user_id: '"uuid"',
    },
    rows: false,
  },
  "portfolio.consume_contact_rate_limit": {
    args: {
      p_key_hash: '"text"',
    },
    rows: false,
  },
  "portfolio.save_section_presentation": {
    args: {
      p_section_key: '"text"',
      p_copy: '"jsonb"',
      p_navigation: '"jsonb"',
    },
    rows: false,
  },
} as const;
export type ApplicationRoutine = keyof typeof applicationRoutines;

export async function executeRoutine(
  tx: DatabaseTransaction,
  name: ApplicationRoutine,
  args: Record<string, unknown>,
) {
  if (!Object.hasOwn(applicationRoutines, name))
    throw new Error("Unknown application routine.");
  const definition = applicationRoutines[name];
  const parameters = Object.entries(args).map(([key, value]) => {
    if (!Object.hasOwn(definition.args, key))
      throw new Error("Unknown routine argument.");
    const cast = (definition.args as Record<string, string>)[key]!;
    const parameter =
      cast.includes("jsonb") && value !== null ? JSON.stringify(value) : value;
    return sql`${sql.identifier(key)} => ${sql.param(parameter)}::${sql.raw(cast)}`;
  });
  const [schema, fn] = name.split(".");
  const call = sql`${sql.identifier(schema!)}.${sql.identifier(fn!)}(${sql.join(parameters, sql`, `)})`;
  const result = definition.rows
    ? await tx.execute(
        sql`select coalesce(jsonb_agg(to_jsonb(result)), '[]'::jsonb) as value from ${call} result`,
      )
    : await tx.execute(sql`select to_jsonb(${call}) as value`);
  return result[0]?.value ?? null;
}
