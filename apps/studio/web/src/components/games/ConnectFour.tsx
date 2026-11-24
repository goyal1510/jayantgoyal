"use client";

import { LogIn } from "lucide-react";
import { GamePageHeader } from "./game-page-frame";
import { GameAction } from "./game-action";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  Bot,
  Loader2,
  RefreshCcw,
  Settings,
  Circle,
  Users,
  Globe2,
} from "lucide-react";
import { toast } from "@jayantgoyal/web-ui/sonner";

import { Button } from "@jayantgoyal/web-ui/button";
import { Card, CardContent } from "@jayantgoyal/web-ui/card";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { cn } from "@jayantgoyal/web-ui/lib/utils";

import {
  GameSetupPathPicker,
  GameSetupSheet,
  GameSetupFooter,
  type GameSetupPath,
} from "@/components/games/game-setup-sheet";
import {
  useConnectFour,
  ROWS,
  COLS,
} from "@/components/games/use-connect-four";

export function ConnectFour() {
  const router = useRouter();
  const {
    mode,
    board,
    currentPlayer,
    winner,
    isDraw,
    isLoading,
    showSetupSheet,
    setShowSetupSheet,
    playerR,
    setPlayerR,
    playerY,
    setPlayerY,
    lastMove,
    winningLine,
    animatingCell,
    isProcessingMove,
    resetBoard,
    startSession,
    handleColumnClick,
  } = useConnectFour();
  const [setupPath, setSetupPath] = useState<GameSetupPath>("local");
  const [onlineName, setOnlineName] = useState("Player Red");
  const [joinCode, setJoinCode] = useState("");
  const [isCreatingOnlineRoom, setIsCreatingOnlineRoom] = useState(false);

  const createOnlineRoom = async () => {
    setIsCreatingOnlineRoom(true);
    const response = await fetch("/api/games/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameSlug: "connect-four",
        displayName: onlineName,
      }),
    });
    setIsCreatingOnlineRoom(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Unable to create online room");
      return;
    }

    const data = await response.json();
    const roomCode = data?.session?.session?.room_code;
    if (typeof roomCode !== "string") {
      toast.error("Room created, but no room code was returned");
      return;
    }

    router.push(`/games/connect-four/room/${roomCode}`);
  };

  const joinOnlineRoom = () => {
    const roomCode = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6,10}$/.test(roomCode)) {
      toast.error("Enter a valid room code");
      return;
    }
    router.push(`/games/connect-four/room/${roomCode}`);
  };

  const selectSetupPath = (path: GameSetupPath) => {
    setSetupPath(path);
  };

  return (
    <>
      <GamePageHeader
        game="connect-four"
        actions={
          <>
            <GameAction
              icon={Settings}
              label="Setup"
              onClick={() => setShowSetupSheet(true)}
              disabled={isLoading}
            />
            <GameAction
              icon={RefreshCcw}
              label="Reset board"
              onClick={resetBoard}
              disabled={isLoading}
            />
          </>
        }
      />
      <Card className="border-0 bg-transparent shadow-none">
        <CardContent className="space-y-5 p-0">
          <div
            className="flex flex-wrap items-center gap-5 text-sm"
            role="status"
          >
            {(
              [
                { id: "R", name: playerR, color: "text-red-600" },
                { id: "Y", name: playerY, color: "text-yellow-500" },
              ] as const
            ).map((player) => (
              <span key={player.id} className="inline-flex items-center gap-2">
                <Circle
                  aria-hidden="true"
                  className={cn("size-4 fill-current", player.color)}
                />
                <span className="sr-only">
                  {player.id === "R" ? "Red" : "Yellow"}:{" "}
                </span>
                <span
                  className={
                    currentPlayer === player.id
                      ? "font-semibold"
                      : "text-muted-foreground"
                  }
                >
                  {player.name}
                </span>
                {!winner && !isDraw && currentPlayer === player.id && (
                  <span className="text-muted-foreground">· To play</span>
                )}
              </span>
            ))}
            {(winner || isDraw) && (
              <span className="font-semibold">
                {winner
                  ? `Winner: ${winner === "R" ? playerR : playerY}`
                  : "Draw"}
              </span>
            )}
          </div>
          <div className="flex justify-center">
            <div className="w-full max-w-lg rounded-xl border-4 border-[#315fb5] bg-[#4b7fea] p-2">
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {Array.from({ length: COLS }).map((_, col) => (
                  <div key={col} className="flex flex-col">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mb-1 h-10 w-full px-0"
                      aria-label={`Drop in column ${col + 1}`}
                      onClick={() => handleColumnClick(col)}
                      disabled={
                        !!winner ||
                        !!isDraw ||
                        isLoading ||
                        isProcessingMove ||
                        (mode === "vs_computer" && currentPlayer === "Y")
                      }
                    >
                      <ArrowDown className="size-4" />
                    </Button>
                    <div className="relative space-y-1">
                      {Array.from({ length: ROWS }).map((_, row) => {
                        const cell = board[row]![col]!;
                        const isLastMove =
                          lastMove?.row === row && lastMove?.col === col;
                        const isWinning = winningLine.some(
                          (w) => w.row === row && w.col === col,
                        );
                        return (
                          <div
                            key={`${row}-${col}`}
                            className={cn(
                              "aspect-square w-full min-w-0 rounded-full border-2 flex items-center justify-center transition-all relative",
                              cell === "R" && "bg-red-500 border-red-600",
                              cell === "Y" && "bg-yellow-400 border-yellow-500",
                              cell === "" &&
                                "bg-[#fff8ef] border-[#315fb5] dark:bg-[#202124] dark:border-[#6d8fd4]",
                              isLastMove &&
                                "ring-4 ring-blue-400 ring-offset-2",
                              isWinning &&
                                "ring-4 ring-green-400 ring-offset-2 animate-pulse",
                            )}
                          >
                            {cell === "R" && (
                              <Circle
                                className="h-6 w-6 sm:h-8 sm:w-8 text-red-700"
                                fill="currentColor"
                              />
                            )}
                            {cell === "Y" && (
                              <Circle
                                className="h-6 w-6 sm:h-8 sm:w-8 text-yellow-600"
                                fill="currentColor"
                              />
                            )}
                          </div>
                        );
                      })}
                      {animatingCell && animatingCell.col === col && (
                        <div
                          className={cn(
                            "absolute left-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center z-10",
                            currentPlayer === "R" &&
                              "bg-red-500 border-red-600",
                            currentPlayer === "Y" &&
                              "bg-yellow-400 border-yellow-500",
                            "coin-drop-animation",
                          )}
                          style={{
                            top: `calc(${animatingCell.row} * (100% / ${ROWS}))`,
                          }}
                        >
                          <Circle
                            className={cn(
                              "h-6 w-6 sm:h-8 sm:w-8",
                              currentPlayer === "R"
                                ? "text-red-700"
                                : "text-yellow-600",
                            )}
                            fill="currentColor"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Computer is thinking...
            </div>
          )}
        </CardContent>
      </Card>

      <GameSetupSheet
        open={showSetupSheet}
        onOpenChange={setShowSetupSheet}
        title="Set Up Connect Four"
        footer={
          <GameSetupFooter
            onCancel={() => setShowSetupSheet(false)}
            onConfirm={() => {
              void (setupPath === "online"
                ? createOnlineRoom()
                : startSession(
                    setupPath === "computer" ? "vs_computer" : "local_pvp",
                  ));
            }}
            label={
              setupPath === "online"
                ? "Create room"
                : setupPath === "computer"
                  ? "Play computer"
                  : "Start local match"
            }
            pending={isLoading || isCreatingOnlineRoom}
          />
        }
      >
        <div className="space-y-7">
          <section className="space-y-3">
            <Label className="text-sm font-semibold">
              How do you want to play?
            </Label>
            <GameSetupPathPicker
              value={setupPath}
              onValueChange={selectSetupPath}
              options={[
                {
                  value: "local",
                  label: "Local",
                  description: "Two players, one device.",
                  icon: <Users className="size-4" />,
                },
                {
                  value: "computer",
                  label: "Computer",
                  description: "You play as Red.",
                  icon: <Bot className="size-4" />,
                },
                {
                  value: "online",
                  label: "Online",
                  description: "Create or join a room.",
                  icon: <Globe2 className="size-4" />,
                },
              ]}
            />
          </section>

          {setupPath === "online" ? (
            <section className="space-y-5 rounded-2xl border border-border/70 bg-muted/25 p-4">
              <div className="space-y-2">
                <Label htmlFor="connect-online-name">Your display name</Label>
                <Input
                  id="connect-online-name"
                  value={onlineName}
                  onChange={(event) => setOnlineName(event.target.value)}
                />
              </div>
              <div className="space-y-2 border-t border-border/70 pt-4">
                <Label htmlFor="connect-room-code">Already have a room?</Label>
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <Input
                    id="connect-room-code"
                    value={joinCode}
                    onChange={(event) =>
                      setJoinCode(event.target.value.toUpperCase())
                    }
                    placeholder="Room code"
                    maxLength={10}
                  />
                  <GameAction
                    type="button"
                    variant="outline"
                    onClick={joinOnlineRoom}
                    icon={LogIn}
                    label="Join room"
                  />
                </div>
              </div>
            </section>
          ) : (
            <section className="space-y-4">
              <div>
                <h3 className="font-semibold">Player Names</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {setupPath === "computer"
                    ? "You play as Red. The computer takes Yellow."
                    : "Choose the names shown during this match."}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="connect-player-red">Red</Label>
                  <Input
                    id="connect-player-red"
                    value={playerR}
                    onChange={(event) => setPlayerR(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="connect-player-yellow">Yellow</Label>
                  <Input
                    id="connect-player-yellow"
                    value={playerY}
                    onChange={(event) => setPlayerY(event.target.value)}
                    disabled={setupPath === "computer"}
                  />
                </div>
              </div>
            </section>
          )}
        </div>
      </GameSetupSheet>
    </>
  );
}
