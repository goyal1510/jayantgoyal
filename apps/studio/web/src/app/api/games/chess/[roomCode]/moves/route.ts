import { backendQueryData } from "@jayantgoyal/web-auth/data";
import { Chess } from "chess.js";
import { NextResponse, type NextRequest } from "next/server";

import {
  colorToSeat,
  createChessState,
  getChessCompletion,
  parseChessState,
  seatToColor,
} from "@/lib/games/chess";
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

  const body = await request.json();
  const movePayload = asJsonObject(body?.movePayload);
  const from = typeof movePayload.from === "string" ? movePayload.from : null;
  const to = typeof movePayload.to === "string" ? movePayload.to : null;
  const promotion =
    typeof movePayload.promotion === "string" ? movePayload.promotion : "q";

  if (!from || !to || !isSafeJsonPayload(movePayload)) {
    return NextResponse.json(
      { error: "A valid chess move is required." },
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
        ["game_slug", "eq", "chess"],
      ],
    },
  );

  if (sessionError || !session) {
    return NextResponse.json(
      { error: "Chess room not found." },
      { status: 404 },
    );
  }

  if (session.status !== "active") {
    return NextResponse.json(
      { error: "Chess room is not active." },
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

  if (!participant) {
    return NextResponse.json(
      { error: "You have not joined this room." },
      { status: 403 },
    );
  }

  const participantColor = seatToColor(participant.seat);
  const currentState = parseChessState(session.state);
  const chess = new Chess(currentState.fen);

  if (!participantColor || participantColor !== chess.turn()) {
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

  const move = (() => {
    try {
      return chess.move({ from, to, promotion });
    } catch {
      return null;
    }
  })();
  if (!move) {
    return NextResponse.json({ error: "Illegal chess move." }, { status: 400 });
  }

  const nextSeat = colorToSeat(chess.turn());
  const { data: nextParticipant } = await backendQueryData(
    supabase,
    "studio.game_session_participants",
    {
      select: "id",
      one: "maybe",
      filters: [
        ["session_id", "eq", session.id],
        ["seat", "eq", nextSeat],
        ["left_at", "is", null],
      ],
    },
  );

  const resultingState = createChessState(chess, {
    from: move.from,
    to: move.to,
    san: move.san,
  });
  const winnerParticipantId = chess.isCheckmate() ? participant.id : null;
  const completion = getChessCompletion(chess, winnerParticipantId);
  const moveNumber = (await getCurrentMoveNumber(supabase, session.id)) + 1;

  const { error: actionError } = await recordOnlineGameAction(supabase, {
    actorUserId: user.id,
    sessionId: session.id,
    participantId: participant.id,
    moveNumber,
    movePayload: {
      type: "chess_move",
      from: move.from,
      to: move.to,
      san: move.san,
      beforeFen: move.before,
      afterFen: move.after,
      promotion: move.promotion ?? null,
    },
    resultingState,
    nextTurnParticipantId: completion ? null : (nextParticipant?.id ?? null),
    winnerParticipantId:
      completion?.outcome === "win"
        ? winnerParticipantId
        : session.winner_participant_id,
    sessionStatus: completion ? "completed" : session.status,
    completedAt: completion ? new Date().toISOString() : session.completed_at,
    result: completion
      ? {
          outcome: completion.outcome,
          winnerParticipantId:
            completion.outcome === "win" ? winnerParticipantId : null,
          summary: completion,
        }
      : null,
  });

  if (actionError) {
    console.error("Error recording chess action:", actionError);
    return NextResponse.json(
      {
        error:
          actionError.code === "P0001"
            ? "The game changed. Refresh and try again."
            : "Unable to record chess move.",
      },
      { status: actionError.code === "P0001" ? 409 : 500 },
    );
  }

  const bundle = await getOnlineSessionBundle(supabase, session.id);
  return NextResponse.json({ session: bundle });
}
