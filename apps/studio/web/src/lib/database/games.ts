import { sql } from "drizzle-orm";
import {
  databaseError,
  requireCapability,
  type DatabaseTransaction,
} from "@jayantgoyal/database";
/** Lock the session before validating sequence and committing a complete game action. */
export async function recordGameAction(
  tx: DatabaseTransaction,
  user: string,
  a: Record<string, unknown>,
) {
  if (a.p_actor_user_id !== user) databaseError("42501");
  await requireCapability(tx, "studio.games.play");
  const [session] = await tx.execute(
    sql`select status from studio.game_sessions where id=${a.p_session_id}::uuid for update`,
  );
  if (!session) databaseError("P0002");
  if (session.status !== "active") databaseError("P0001");
  const participants = await tx.execute(
    sql`select id,user_id,left_at from studio.game_session_participants where session_id=${a.p_session_id}::uuid`,
  );
  if (
    !participants.some(
      (p) =>
        p.id === a.p_participant_id && p.user_id === user && p.left_at === null,
    )
  )
    databaseError("42501");
  for (const key of [
    "p_next_turn_participant_id",
    "p_winner_participant_id",
    "p_result_winner_participant_id",
  ]) {
    if (
      a[key] != null &&
      !participants.some(
        (p) =>
          p.id === a[key] &&
          (key !== "p_next_turn_participant_id" || p.left_at === null),
      )
    )
      databaseError("23503");
  }
  const [move] = await tx.execute(
    sql`select coalesce(max(move_number),0)+1 as next from studio.game_session_moves where session_id=${a.p_session_id}::uuid`,
  );
  if (move!.next !== a.p_move_number) databaseError("P0001");
  await tx.execute(
    sql`insert into studio.game_session_moves(session_id,participant_id,move_number,move_payload,resulting_state) values(${a.p_session_id}::uuid,${a.p_participant_id}::uuid,${a.p_move_number}::integer,${JSON.stringify(a.p_move_payload)}::jsonb,${JSON.stringify(a.p_resulting_state)}::jsonb)`,
  );
  if (a.p_result_outcome != null)
    await tx.execute(
      sql`insert into studio.game_session_results(session_id,winner_participant_id,outcome,summary) values(${a.p_session_id}::uuid,${a.p_result_winner_participant_id ?? null}::uuid,${a.p_result_outcome},${JSON.stringify(a.p_result_summary ?? {})}::jsonb) on conflict(session_id) do update set winner_participant_id=excluded.winner_participant_id,outcome=excluded.outcome,summary=excluded.summary`,
    );
  await tx.execute(
    sql`update studio.game_sessions set state=${JSON.stringify(a.p_resulting_state)}::jsonb,current_turn_participant_id=${a.p_next_turn_participant_id}::uuid,winner_participant_id=${a.p_winner_participant_id}::uuid,status=${a.p_session_status}::studio.game_session_status,completed_at=${a.p_completed_at}::timestamptz where id=${a.p_session_id}::uuid`,
  );
  return a.p_move_number;
}
