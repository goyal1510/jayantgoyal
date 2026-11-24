"use client";

import * as React from "react";
import { LogIn } from "lucide-react";
import { Chess } from "chess.js";
import { useRouter } from "next/navigation";
import { Globe2, RotateCcw } from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";

import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";

import { ChessBoard } from "./chess-board";
import { GamePageHeader } from "./game-page-frame";
import { GameAction } from "./game-action";
import {
  GameSetupSheet,
  GameSetupFooter,
} from "@/components/games/game-setup-sheet";
import {
  createChessState,
  getChessCompletion,
  type ChessSquare,
} from "@/lib/games/chess";

export function ChessGame() {
  const router = useRouter();
  const [chess, setChess] = React.useState(() => new Chess());
  const [selected, setSelected] = React.useState<ChessSquare | null>(null);
  const [lastSan, setLastSan] = React.useState<string | null>(null);
  const [onlineName, setOnlineName] = React.useState("White Player");
  const [joinCode, setJoinCode] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [showOnlineSetup, setShowOnlineSetup] = React.useState(false);

  const legalTargets = React.useMemo(() => {
    if (!selected) return new Set<string>();
    return new Set(
      chess.moves({ square: selected, verbose: true }).map((move) => move.to),
    );
  }, [chess, selected]);

  const reset = () => {
    setChess(new Chess());
    setSelected(null);
    setLastSan(null);
  };

  const onSquareClick = (square: ChessSquare) => {
    const piece = chess.get(square);

    if (!selected) {
      if (piece?.color === chess.turn()) setSelected(square);
      return;
    }

    if (selected === square) {
      setSelected(null);
      return;
    }

    const next = new Chess(chess.fen());
    const move = (() => {
      try {
        return next.move({ from: selected, to: square, promotion: "q" });
      } catch {
        return null;
      }
    })();

    if (!move) {
      if (piece?.color === chess.turn()) setSelected(square);
      return;
    }

    setChess(next);
    setLastSan(move.san);
    setSelected(null);
  };

  const createOnlineRoom = async () => {
    setCreating(true);
    const response = await fetch("/api/games/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameSlug: "chess",
        displayName: onlineName,
        settings: { initialState: createChessState(new Chess()) },
      }),
    });
    setCreating(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Unable to create chess room");
      return;
    }

    const data = await response.json();
    const roomCode = data?.session?.session?.room_code;
    if (typeof roomCode !== "string") {
      toast.error("Room created, but no room code was returned");
      return;
    }

    router.push(`/games/chess/room/${roomCode}`);
  };

  const joinOnlineRoom = () => {
    const roomCode = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6,10}$/.test(roomCode)) {
      toast.error("Enter a valid room code");
      return;
    }
    router.push(`/games/chess/room/${roomCode}`);
  };

  const status = getChessCompletion(chess, null)
    ? chess.isCheckmate()
      ? "Checkmate"
      : "Draw"
    : chess.inCheck()
      ? "Check"
      : `${chess.turn() === "w" ? "White" : "Black"} to move`;

  return (
    <>
      <GamePageHeader
        game="chess"
        actions={
          <>
            <GameAction
              icon={Globe2}
              label="Play online"
              onClick={() => setShowOnlineSetup(true)}
            />
            <GameAction icon={RotateCcw} label="Reset board" onClick={reset} />
          </>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,620px)_minmax(12rem,1fr)]">
        <div className="min-w-0 space-y-3">
          <p role="status" className="text-sm font-medium">
            {status}
          </p>
          <ChessBoard
            chess={chess}
            selected={selected}
            legalTargets={legalTargets}
            onSquareClick={onSquareClick}
          />
        </div>
        <aside className="min-w-0 space-y-5 text-sm">
          <div className="flex items-center justify-between gap-3 border-b pb-3">
            <span>White · Black</span>
            <span className="text-muted-foreground">
              {chess.history().length} moves
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Last move</span>
            <span className="font-mono">{lastSan ?? "—"}</span>
          </div>
          <h2 className="font-semibold">Move History</h2>
          {!chess.history().length ? (
            <p className="text-muted-foreground">
              Play a move to start the history.
            </p>
          ) : (
            <ol className="max-h-80 space-y-2 overflow-y-auto font-mono">
              {chess.history().map((move, i) => (
                <li key={i}>
                  {i + 1}. {move}
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>

      <GameSetupSheet
        open={showOnlineSetup}
        onOpenChange={setShowOnlineSetup}
        title="Play Chess Online"
        footer={
          <GameSetupFooter
            onCancel={() => setShowOnlineSetup(false)}
            onConfirm={() => {
              void createOnlineRoom();
            }}
            label={"Create table"}
            pending={creating}
          />
        }
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="chess-online-name">Your display name</Label>
            <Input
              id="chess-online-name"
              value={onlineName}
              onChange={(event) => setOnlineName(event.target.value)}
            />
          </div>
          <div className="space-y-2 rounded-2xl border border-border/70 bg-muted/25 p-4">
            <Label htmlFor="chess-room-code">Already have a room?</Label>
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <Input
                id="chess-room-code"
                value={joinCode}
                onChange={(event) =>
                  setJoinCode(event.target.value.toUpperCase())
                }
                placeholder="Room code"
                maxLength={10}
              />
              <GameAction
                variant="outline"
                onClick={joinOnlineRoom}
                icon={LogIn}
                label="Join room"
              />
            </div>
          </div>
        </div>
      </GameSetupSheet>
    </>
  );
}
