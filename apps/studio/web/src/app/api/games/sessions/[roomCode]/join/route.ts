import { backendQueryData } from "@jayantgoyal/web-auth/data";
import { NextResponse, type NextRequest } from "next/server";

import {
  getSeatForIndex,
  isOnlineGameSlug,
  normalizeDisplayName,
  normalizeRoomCode,
} from "@/lib/games/online-sessions";
import { getOnlineSessionBundle } from "@/lib/games/online-sessions.server";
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
  const displayName = normalizeDisplayName(
    body?.displayName,
    user.email?.split("@")[0] ?? "Player",
  );
  const supabase = auth;

  const { data: session, error: sessionError } = await backendQueryData(
    supabase,
    "studio.game_sessions",
    { select: "*", one: "single", filters: [["room_code", "eq", roomCode]] },
  );

  if (sessionError || !session || !isOnlineGameSlug(session.game_slug)) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  if (session.status !== "waiting" && session.status !== "active") {
    return NextResponse.json(
      { error: "This session is no longer joinable." },
      { status: 409 },
    );
  }

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "This session has expired." },
      { status: 410 },
    );
  }

  const { data: existingParticipant } = await backendQueryData(
    supabase,
    "studio.game_session_participants",
    {
      select: "*",
      one: "maybe",
      filters: [
        ["session_id", "eq", session.id],
        ["user_id", "eq", user.id],
      ],
    },
  );

  if (existingParticipant) {
    await backendQueryData(supabase, "studio.game_session_participants", {
      operation: "update",
      values: {
        display_name: displayName,
        last_seen_at: new Date().toISOString(),
        left_at: null,
      },
      filters: [["id", "eq", existingParticipant.id]],
    });

    const bundle = await getOnlineSessionBundle(supabase, session.id);
    return NextResponse.json({ session: bundle });
  }

  const { data: activeParticipants, error: participantsError } =
    await backendQueryData(supabase, "studio.game_session_participants", {
      select: "seat",
      filters: [
        ["session_id", "eq", session.id],
        ["left_at", "is", null],
      ],
      order: [["joined_at", true]],
    });

  if (participantsError) {
    console.error("Error loading game participants:", participantsError);
    return NextResponse.json(
      { error: "Unable to load session participants." },
      { status: 500 },
    );
  }

  if ((activeParticipants?.length ?? 0) >= session.max_players) {
    return NextResponse.json(
      { error: "This session is full." },
      { status: 409 },
    );
  }

  const usedSeats = new Set(
    (activeParticipants ?? []).map((participant) => participant.seat),
  );
  let nextSeat = getSeatForIndex(
    session.game_slug,
    activeParticipants?.length ?? 0,
  );
  for (
    let index = 0;
    usedSeats.has(nextSeat) && index < session.max_players;
    index++
  ) {
    nextSeat = getSeatForIndex(session.game_slug, index);
  }

  const { error: joinError } = await backendQueryData(
    supabase,
    "studio.game_session_participants",
    {
      operation: "insert",
      values: {
        session_id: session.id,
        user_id: user.id,
        display_name: displayName,
        seat: nextSeat,
        is_host: false,
      },
    },
  );

  if (joinError) {
    console.error("Error joining game session:", joinError);
    return NextResponse.json(
      { error: "Unable to join session." },
      { status: 500 },
    );
  }

  const nextStatus =
    (activeParticipants?.length ?? 0) + 1 >= session.max_players
      ? "active"
      : "waiting";
  if (nextStatus !== session.status) {
    await backendQueryData(supabase, "studio.game_sessions", {
      operation: "update",
      values: {
        status: nextStatus,
        started_at: nextStatus === "active" ? new Date().toISOString() : null,
      },
      filters: [["id", "eq", session.id]],
    });
  }

  const bundle = await getOnlineSessionBundle(supabase, session.id);
  return NextResponse.json({ session: bundle });
}
