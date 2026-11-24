"use client";
import {
  Copy,
  Dice1,
  Dice2,
  Dice3,
  Dice4,
  Dice5,
  Dice6,
  Dices,
  LogIn,
  Circle,
  ArrowRight,
} from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { cn } from "@jayantgoyal/web-ui/lib/utils";
import { GamePageHeader } from "./game-page-frame";
import { GameAction } from "./game-action";
import { OnlineLudoBoard } from "./online-ludo-board";
import type { JsonObject } from "@/lib/games/online-sessions";
import {
  getFinishedLudoTokenCount,
  LUDO_SEAT_META,
  type LudoSeat,
  type LudoState,
} from "@/lib/games/ludo";

export interface LudoPlayer {
  id: string;
  display_name: string;
  seat: LudoSeat;
  user_id: string;
}

/** Presents an active room without owning auth, realtime subscriptions or network writes. */
export function LudoMatchView({
  roomCode,
  status,
  state,
  participants,
  myParticipantId,
  sessionStatus,
  isMyTurn,
  legalTokenIds,
  submittingAction,
  submitAction,
  copyInvite,
  needsJoin,
  displayName,
  onNameChange,
  onJoin,
  joining,
}: {
  roomCode: string;
  status: string;
  state: LudoState;
  participants: LudoPlayer[];
  myParticipantId?: string;
  sessionStatus?: string;
  isMyTurn: boolean;
  legalTokenIds: string[];
  submittingAction: boolean;
  submitAction: (payload: JsonObject) => Promise<void>;
  copyInvite: () => Promise<void>;
  needsJoin: boolean;
  displayName: string;
  onNameChange: (value: string) => void;
  onJoin: () => Promise<void>;
  joining: boolean;
}) {
  const diceValue = state.diceValue ?? state.lastMove?.diceValue;
  const Dice =
    [Dices, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6][diceValue ?? 0] ?? Dices;
  const playerColors = {
    P1: "text-red-600",
    P2: "text-emerald-600",
    P3: "text-amber-500",
    P4: "text-sky-600",
  };
  return (
    <div className="space-y-5">
      <GamePageHeader
        game="ludo"
        actions={
          <>
            <span className="hidden font-mono text-sm text-muted-foreground sm:inline">
              {roomCode}
            </span>
            <GameAction
              icon={Copy}
              label="Copy invite"
              onClick={() => void copyInvite()}
            />
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_minmax(14rem,1fr)]">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p role="status" className="font-medium">
              {status}
            </p>
            <span className="font-mono text-xs text-muted-foreground sm:hidden">
              {roomCode}
            </span>
          </div>
          <OnlineLudoBoard
            state={state}
            isMyTurn={isMyTurn}
            legalTokenIds={legalTokenIds}
            submittingAction={submittingAction}
            submitAction={submitAction}
          />
          <div className="flex flex-wrap items-center gap-4">
            <Dice
              aria-label={
                diceValue ? `Last roll: ${diceValue}` : "Not rolled yet"
              }
              className="size-11"
            />
            <GameAction
              icon={Dices}
              label="Roll dice"
              variant="default"
              onClick={() => void submitAction({ action: "roll" })}
              disabled={
                !isMyTurn ||
                state.phase !== "roll" ||
                submittingAction ||
                sessionStatus !== "active"
              }
            />
            <span className="text-sm text-muted-foreground">
              Turn {state.turnNumber}
            </span>
          </div>
          {isMyTurn && state.phase === "move" && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Choose a highlighted token on the board, or below.
              </p>
              <div className="flex flex-wrap gap-2">
                {state.tokens
                  .filter((token) => legalTokenIds.includes(token.id))
                  .map((token) => (
                    <Button
                      key={token.id}
                      className="size-11"
                      aria-label={`Move token ${token.index + 1}`}
                      disabled={submittingAction}
                      onClick={() =>
                        void submitAction({ action: "move", tokenId: token.id })
                      }
                    >
                      {token.index + 1}
                    </Button>
                  ))}
              </div>
            </div>
          )}
          {state.lastMove?.action === "move" && (
            <p className="text-sm text-muted-foreground">
              {LUDO_SEAT_META[state.lastMove.seat].label} moved{" "}
              {state.lastMove.diceValue} squares
              {state.lastMove.capturedTokenIds?.length
                ? ` · ${state.lastMove.capturedTokenIds?.length} captured`
                : ""}
            </p>
          )}
        </section>
        <aside className="min-w-0 space-y-5 text-sm">
          {needsJoin && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void onJoin();
              }}
            >
              <h2 className="font-semibold">Join Room</h2>
              <Label htmlFor="ludo-room-name">Your display name</Label>
              <div className="flex gap-2">
                <Input
                  id="ludo-room-name"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => onNameChange(e.target.value)}
                />
                <GameAction
                  icon={LogIn}
                  label="Join room"
                  type="submit"
                  disabled={joining}
                />
              </div>
            </form>
          )}
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Players</h2>
            <span className="text-muted-foreground">
              First {state.targetTokens} home wins
            </span>
          </div>
          <ul className="divide-y">
            {state.activeSeats.map((seat) => {
              const player = participants.find((p) => p.seat === seat);
              const current =
                state.currentSeat === seat && sessionStatus === "active";
              return (
                <li key={seat} className="flex items-center gap-3 py-3">
                  <Circle
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0 fill-current",
                      playerColors[seat],
                    )}
                  />
                  <span className="sr-only">
                    {LUDO_SEAT_META[seat].label}:{" "}
                  </span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate",
                      current && "font-semibold",
                    )}
                  >
                    {player?.display_name ?? "Waiting for player"}
                    {player?.id === myParticipantId && " (you)"}
                  </span>
                  {current && (
                    <ArrowRight aria-label="Current turn" className="size-4" />
                  )}
                  <span className="tabular-nums text-muted-foreground">
                    {getFinishedLudoTokenCount(state, seat)}/
                    {state.targetTokens}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="text-sm leading-6 text-muted-foreground">
            Roll a six to leave home. Highlighted tokens can move. Safe squares
            protect tokens from capture.
          </p>
        </aside>
      </div>
    </div>
  );
}
