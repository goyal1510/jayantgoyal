import { backendQueryData } from "@jayantgoyal/web-auth/data";
import { runStudioCommand as callData } from "@/lib/database/commands";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { OnlineSessionBundle } from "@/lib/games/online-sessions";

export async function getOnlineSessionBundle(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<OnlineSessionBundle | null> {
  const { data: session, error: sessionError } = await backendQueryData(
    supabase,
    "studio.game_sessions",
    { select: "*", one: "single", filters: [["id", "eq", sessionId]] },
  );

  if (sessionError || !session) return null;

  const [{ data: participants }, { data: moves }, { data: result }] =
    await Promise.all([
      backendQueryData(supabase, "studio.game_session_participants", {
        select: "*",
        filters: [
          ["session_id", "eq", sessionId],
          ["left_at", "is", null],
        ],
        order: [["joined_at", true]],
      }),
      backendQueryData(supabase, "studio.game_session_moves", {
        select: "*",
        filters: [["session_id", "eq", sessionId]],
        order: [["move_number", true]],
      }),
      backendQueryData(supabase, "studio.game_session_results", {
        select: "*",
        one: "maybe",
        filters: [["session_id", "eq", sessionId]],
      }),
    ]);

  return {
    session,
    participants: participants ?? [],
    moves: moves ?? [],
    result: result ?? null,
  };
}

export async function getCurrentMoveNumber(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<number> {
  const { data } = await backendQueryData(
    supabase,
    "studio.game_session_moves",
    {
      select: "move_number",
      limit: 1,
      one: "maybe",
      filters: [["session_id", "eq", sessionId]],
      order: [["move_number", false]],
    },
  );

  return typeof data?.move_number === "number" ? data.move_number : 0;
}

type GameSessionStatus = "waiting" | "active" | "completed" | "abandoned";

interface RecordOnlineGameActionInput {
  actorUserId: string;
  sessionId: string;
  participantId: string;
  moveNumber: number;
  movePayload: Record<string, unknown>;
  resultingState: Record<string, unknown>;
  nextTurnParticipantId: string | null;
  winnerParticipantId: string | null;
  sessionStatus: GameSessionStatus;
  completedAt: string | null;
  result?: {
    outcome: unknown;
    winnerParticipantId: string | null;
    summary: Record<string, unknown>;
  } | null;
}

export async function recordOnlineGameAction(
  supabase: SupabaseClient,
  input: RecordOnlineGameActionInput,
) {
  const resultOutcome = input.result?.outcome;
  if (
    resultOutcome !== undefined &&
    resultOutcome !== "win" &&
    resultOutcome !== "draw" &&
    resultOutcome !== "abandoned"
  ) {
    throw new Error("Invalid online game result outcome");
  }

  return callData(
    supabase,
    "studio.record_game_action",
    {
      p_actor_user_id: input.actorUserId,
      p_session_id: input.sessionId,
      p_participant_id: input.participantId,
      p_move_number: input.moveNumber,
      p_move_payload: input.movePayload,
      p_resulting_state: input.resultingState,
      p_next_turn_participant_id: input.nextTurnParticipantId,
      p_winner_participant_id: input.winnerParticipantId,
      p_session_status: input.sessionStatus,
      p_completed_at: input.completedAt,
      p_result_outcome: resultOutcome ?? null,
      p_result_winner_participant_id: input.result?.winnerParticipantId ?? null,
      p_result_summary: input.result?.summary ?? null,
    },
    true,
  );
}
