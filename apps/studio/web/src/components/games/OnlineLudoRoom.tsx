"use client";

import * as React from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";
import { GameAction } from "./game-action";
import { LudoMatchView, type LudoPlayer } from "./ludo-match-view";
import type {
  JsonObject,
  OnlineSessionBundle,
} from "@/lib/games/online-sessions";
import {
  getLegalLudoMoves,
  LUDO_SEAT_META,
  parseLudoState,
  isLudoSeat,
  type LudoState,
} from "@/lib/games/ludo";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Participant = LudoPlayer;

type Session = {
  id: string;
  room_code: string;
  status: "waiting" | "active" | "completed" | "abandoned";
  current_turn_participant_id: string | null;
  state: LudoState | JsonObject;
};

function coerceBundle(bundle: OnlineSessionBundle | null): {
  session: Session | null;
  participants: Participant[];
} {
  if (!bundle?.session) return { session: null, participants: [] };
  return {
    session: bundle.session as Session,
    participants: bundle.participants.flatMap((player) =>
      typeof player.id === "string" &&
      typeof player.display_name === "string" &&
      typeof player.user_id === "string" &&
      isLudoSeat(player.seat)
        ? [
            {
              id: player.id,
              display_name: player.display_name,
              user_id: player.user_id,
              seat: player.seat,
            },
          ]
        : [],
    ),
  };
}

/** Every HTTP path checks the response and preserves the previous room on failed writes. */
async function readRoom(response: Response) {
  const data = (await response.json()) as {
    error?: string;
    session?: OnlineSessionBundle;
  };
  if (!response.ok || !data.session)
    throw new Error(data.error || "Unable to load room.");
  const bundle = coerceBundle(data.session);
  if (!bundle.session) throw new Error("Room not found.");
  return bundle;
}

/** Coordinate room state, realtime updates and player actions around the Ludo board. */
export function OnlineLudoRoom({ roomCode }: { roomCode: string }) {
  const supabase = React.useMemo(() => createSupabaseBrowserClient(), []);
  const [userId, setUserId] = React.useState<string | null>(null);
  const [session, setSession] = React.useState<Session | null>(null);
  const [participants, setParticipants] = React.useState<Participant[]>([]);
  const [displayName, setDisplayName] = React.useState("Player");
  const [loading, setLoading] = React.useState(true);
  const [joining, setJoining] = React.useState(false);
  const [submittingAction, setSubmittingAction] = React.useState(false);
  const [needsJoin, setNeedsJoin] = React.useState(false);
  const [loadError, setLoadError] = React.useState("");

  const refreshRoom = React.useCallback(async () => {
    setLoadError("");
    let response: Response;
    try {
      response = await fetch(
        `/api/games/sessions?roomCode=${encodeURIComponent(roomCode)}`,
        { cache: "no-store" },
      );
    } catch {
      setLoadError("Unable to load this room.");
      setLoading(false);
      return;
    }
    if (response.status === 403) {
      setNeedsJoin(true);
      setLoading(false);
      return;
    }
    try {
      const bundle = await readRoom(response);
      setSession(bundle.session);
      setParticipants(bundle.participants);
      setNeedsJoin(false);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load room.",
      );
    } finally {
      setLoading(false);
    }
  }, [roomCode]);

  React.useEffect(() => {
    supabase.auth.getUser().then(({ data, error }) => {
      if (error) {
        setUserId(null);
        return;
      }
      setUserId(data.user?.id ?? null);
      setDisplayName(data.user?.email?.split("@")[0] ?? "Player");
    });
  }, [supabase]);

  React.useEffect(() => {
    refreshRoom();
  }, [refreshRoom]);

  React.useEffect(() => {
    if (!session?.id) return;

    const channel = supabase
      .channel(`ludo-${session.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "studio",
          table: "game_sessions",
          filter: `id=eq.${session.id}`,
        },
        refreshRoom,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "studio",
          table: "game_session_participants",
          filter: `session_id=eq.${session.id}`,
        },
        refreshRoom,
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "studio",
          table: "game_session_moves",
          filter: `session_id=eq.${session.id}`,
        },
        refreshRoom,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshRoom, session?.id, supabase]);

  const state = parseLudoState(session?.state);
  const me = participants.find((participant) => participant.user_id === userId);
  const currentParticipant = participants.find(
    (participant) => participant.seat === state.currentSeat,
  );
  const legalTokenIds = me ? getLegalLudoMoves(state, me.seat) : [];
  const isMyTurn =
    session?.status === "active" &&
    me?.seat === state.currentSeat &&
    (!session.current_turn_participant_id ||
      session.current_turn_participant_id === me.id);
  const status =
    session?.status === "waiting"
      ? `Waiting for ${Math.max(0, state.activeSeats.length - participants.length)} player${state.activeSeats.length - participants.length === 1 ? "" : "s"}`
      : state.winner
        ? `${participants.find((p) => p.seat === state.winner)?.display_name ?? LUDO_SEAT_META[state.winner].label} wins`
        : isMyTurn
          ? state.phase === "roll"
            ? "Your turn — roll the dice"
            : "Your turn — choose a token"
          : `${currentParticipant?.display_name ?? LUDO_SEAT_META[state.currentSeat].label}’s turn`;

  const submitAction = async (actionPayload: JsonObject) => {
    if (submittingAction) return;
    setSubmittingAction(true);
    try {
      const bundle = await readRoom(
        await fetch(`/api/games/ludo/${roomCode}/actions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ actionPayload }),
        }),
      );
      setSession(bundle.session);
      setParticipants(bundle.participants);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update room.",
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const joinRoom = async () => {
    setJoining(true);
    try {
      const bundle = await readRoom(
        await fetch(`/api/games/sessions/${roomCode}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ displayName }),
        }),
      );
      setSession(bundle.session);
      setParticipants(bundle.participants);
      setNeedsJoin(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to join room.",
      );
    } finally {
      setJoining(false);
    }
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/games/ludo/room/${roomCode}`,
      );
      toast.success("Invite link copied");
    } catch {
      toast.error("Unable to copy the invite link. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (loadError)
    return (
      <div role="alert" className="space-y-3">
        <p>{loadError}</p>
        <GameAction
          icon={RotateCcw}
          label="Retry loading room"
          onClick={() => void refreshRoom()}
        />
      </div>
    );
  return (
    <LudoMatchView
      roomCode={roomCode}
      status={status}
      state={state}
      participants={participants}
      myParticipantId={me?.id}
      sessionStatus={session?.status}
      isMyTurn={isMyTurn}
      legalTokenIds={legalTokenIds}
      submittingAction={submittingAction}
      submitAction={submitAction}
      copyInvite={copyInvite}
      needsJoin={needsJoin}
      displayName={displayName}
      onNameChange={setDisplayName}
      onJoin={joinRoom}
      joining={joining}
    />
  );
}
