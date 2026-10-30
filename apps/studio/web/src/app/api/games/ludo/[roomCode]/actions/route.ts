import { backendQueryData } from "@jayantgoyal/web-auth/data";
import { NextResponse, type NextRequest } from "next/server";

import {
  asJsonObject,
  isSafeJsonPayload,
  normalizeRoomCode,
} from "@/lib/games/online-sessions";
import {
  getCurrentMoveNumber,
  getOnlineSessionBundle,
  recordOnlineGameAction,
} from "@/lib/games/online-sessions.server";
import {
  applyLudoMove,
  applyLudoRoll,
  getLegalLudoMoves,
  isLudoSeat,
  ludoStateToJson,
  parseLudoState,
  type LudoSeat,
} from "@/lib/games/ludo";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ roomCode: string }> },
) {
  const auth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await auth.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { roomCode: rawRoomCode } = await params;
  const roomCode = normalizeRoomCode(rawRoomCode);
  if (!roomCode) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const actionPayload = asJsonObject(body?.actionPayload);
  const action = actionPayload.action;

  if (
    (action !== "roll" && action !== "move") ||
    !isSafeJsonPayload(actionPayload)
  ) {
    return NextResponse.json(
      { error: "A valid Ludo action is required." },
      { status: 400 },
    );
  }

  const supabase = auth;
  const { data: session, error: sessionError } = await backendQueryData(
    supabase,
    "studio.game_sessions",
    {
      select: "*",
      one: "single",
      filters: [
        ["room_code", "eq", roomCode],
        ["game_slug", "eq", "ludo"],
      ],
    },
  );

  if (sessionError || !session) {
    return NextResponse.json(
      { error: "Ludo room not found." },
      { status: 404 },
    );
  }

  if (session.status !== "active") {
    return NextResponse.json(
      { error: "Ludo room is not active." },
      { status: 409 },
    );
  }

  const { data: participant } = await backendQueryData(
    supabase,
    "studio.game_session_participants",
    {
      select: "*",
      one: "single",
      filters: [
        ["session_id", "eq", session.id],
        ["user_id", "eq", user.id],
        ["left_at", "is", null],
      ],
    },
  );

  if (!participant || !isLudoSeat(participant.seat)) {
    return NextResponse.json(
      { error: "You have not joined this room." },
      { status: 403 },
    );
  }

  const seat = participant.seat as LudoSeat;
  const currentState = parseLudoState(session.state);

  if (currentState.winner) {
    return NextResponse.json(
      { error: "This Ludo room is already complete." },
      { status: 409 },
    );
  }

  if (seat !== currentState.currentSeat) {
    return NextResponse.json(
      { error: "It is not your turn." },
      { status: 409 },
    );
  }

  if (
    session.current_turn_participant_id &&
    session.current_turn_participant_id !== participant.id
  ) {
    return NextResponse.json(
      { error: "It is not your turn." },
      { status: 409 },
    );
  }

  const moveNumber = (await getCurrentMoveNumber(supabase, session.id)) + 1;
  let nextState = currentState;
  let actionDiceValue: number | null = currentState.diceValue;

  if (action === "roll") {
    if (currentState.phase !== "roll" || currentState.diceValue) {
      return NextResponse.json(
        { error: "Roll is not available right now." },
        { status: 409 },
      );
    }
    const rolledDiceValue = Math.floor(Math.random() * 6) + 1;
    actionDiceValue = rolledDiceValue;
    nextState = applyLudoRoll(currentState, seat, rolledDiceValue);
  } else {
    const tokenId =
      typeof actionPayload.tokenId === "string" ? actionPayload.tokenId : null;
    if (!tokenId || currentState.phase !== "move" || !currentState.diceValue) {
      return NextResponse.json(
        { error: "A movable token is required." },
        { status: 400 },
      );
    }
    if (!getLegalLudoMoves(currentState, seat).includes(tokenId)) {
      return NextResponse.json(
        { error: "That token cannot move." },
        { status: 400 },
      );
    }
    nextState = applyLudoMove(currentState, seat, tokenId);
  }

  const resultingState = ludoStateToJson(nextState);
  let nextParticipantId: string | null = null;
  if (!nextState.winner) {
    const { data: nextParticipant } = await backendQueryData(
      supabase,
      "studio.game_session_participants",
      {
        select: "id",
        one: "maybe",
        filters: [
          ["session_id", "eq", session.id],
          ["seat", "eq", nextState.currentSeat],
          ["left_at", "is", null],
        ],
      },
    );

    nextParticipantId = nextParticipant?.id ?? null;
  }

  const { error: actionError } = await recordOnlineGameAction(supabase, {
    actorUserId: user.id,
    sessionId: session.id,
    participantId: participant.id,
    moveNumber,
    movePayload: {
      type: "ludo_action",
      action,
      diceValue: actionDiceValue,
      tokenId:
        typeof actionPayload.tokenId === "string"
          ? actionPayload.tokenId
          : null,
      seat,
    },
    resultingState,
    nextTurnParticipantId: nextState.winner ? null : nextParticipantId,
    winnerParticipantId: nextState.winner
      ? participant.id
      : session.winner_participant_id,
    sessionStatus: nextState.winner ? "completed" : session.status,
    completedAt: nextState.winner
      ? new Date().toISOString()
      : session.completed_at,
    result: nextState.winner
      ? {
          outcome: "win",
          winnerParticipantId: participant.id,
          summary: {
            outcome: "win",
            winner: nextState.winner,
            targetTokens: nextState.targetTokens,
            turnNumber: nextState.turnNumber,
          },
        }
      : null,
  });

  if (actionError) {
    console.error("Error recording Ludo action:", actionError);
    return NextResponse.json(
      {
        error:
          actionError.code === "P0001"
            ? "The game changed. Refresh and try again."
            : "Unable to record Ludo action.",
      },
      { status: actionError.code === "P0001" ? 409 : 500 },
    );
  }

  const bundle = await getOnlineSessionBundle(supabase, session.id);
  return NextResponse.json({ session: bundle });
}
