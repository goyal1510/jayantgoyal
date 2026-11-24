"use client";

import { LogIn } from "lucide-react";
import { GamePageHeader } from "./game-page-frame";
import { GameAction } from "./game-action";

import { useIsMobile } from "@jayantgoyal/web-ui/hooks/use-mobile";
import { RadioGroup, RadioGroupCard } from "@jayantgoyal/web-ui/radio-group";
import { useState } from "react";
import { Bot, Globe2, RefreshCcw, Settings, Square, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "@jayantgoyal/web-ui/sonner";

import { Card, CardContent, CardHeader } from "@jayantgoyal/web-ui/card";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { cn } from "@jayantgoyal/web-ui/lib/utils";

import {
  GameSetupPathPicker,
  GameSetupSheet,
  GameSetupFooter,
  type GameSetupPath,
} from "@/components/games/game-setup-sheet";
import { useTicTacToe } from "@/components/games/use-tic-tac-toe";
import { EMPTY_TIC_TAC_TOE_STATE } from "@/lib/games/tic-tac-toe";

export function TicTacToe() {
  const router = useRouter();
  const {
    mode,
    board,
    winner,
    isDraw,
    isLoading,
    showSetupSheet,
    setShowSetupSheet,
    playerO,
    playerX,
    moveHistory,
    playerLabels,
    resetBoard,
    startSession,
    handleBoxClick,
  } = useTicTacToe();
  const isMobile = useIsMobile();
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [names, setNames] = useState({ O: playerO, X: playerX });
  const [setupPath, setSetupPath] = useState<GameSetupPath>("local");
  const [onlineName, setOnlineName] = useState("Player X");
  const [joinCode, setJoinCode] = useState("");
  const [creatingRoom, setCreatingRoom] = useState(false);

  const createOnlineRoom = async () => {
    setCreatingRoom(true);
    const response = await fetch("/api/games/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameSlug: "tic-tac-toe",
        displayName: onlineName,
        settings: { initialState: EMPTY_TIC_TAC_TOE_STATE },
      }),
    });
    setCreatingRoom(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Unable to create Tic Tac Toe room");
      return;
    }

    const data = await response.json();
    const roomCode = data?.session?.session?.room_code;
    if (typeof roomCode !== "string") {
      toast.error("Room created, but no room code was returned");
      return;
    }

    router.push(`/games/tic-tac-toe/room/${roomCode}`);
  };

  const joinOnlineRoom = () => {
    const roomCode = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6,10}$/.test(roomCode)) {
      toast.error("Enter a valid room code");
      return;
    }
    router.push(`/games/tic-tac-toe/room/${roomCode}`);
  };

  const selectSetupPath = (path: GameSetupPath) => setSetupPath(path);
  const openSetup = () => {
    setSetupPath(mode === "local_pvp" ? "local" : "computer");
    setNames({ O: playerO, X: playerX });
    setShowSetupSheet(true);
  };
  const matchControls = (
    <>
      <GameAction
        icon={Settings}
        label="Setup"
        onClick={openSetup}
        disabled={isLoading}
      />
      <GameAction
        icon={RefreshCcw}
        label="Reset"
        onClick={resetBoard}
        disabled={isLoading}
      />
    </>
  );

  return (
    <>
      <GamePageHeader game="tic-tac-toe" actions={matchControls} />
      <Card className="overflow-hidden rounded-xl border-0 bg-transparent shadow-none gap-4">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 p-0">
          <RadioGroup
            aria-label="Game mode"
            value={mode === "local_pvp" ? "local" : "computer"}
            onValueChange={(value) => {
              setSetupPath(value as GameSetupPath);
              setNames({ O: playerO, X: playerX });
              setShowSetupSheet(true);
            }}
            className="grid w-full grid-cols-3 gap-1 rounded-lg border p-1 sm:max-w-md"
          >
            {(
              [
                { id: "local", label: "Local", icon: Users },
                { id: "computer", label: "Computer", icon: Bot },
                { id: "online", label: "Online", icon: Globe2 },
              ] as const
            ).map((item) => (
              <RadioGroupCard
                key={item.id}
                value={item.id}
                aria-label={item.label}
                className="min-h-10 justify-center gap-2 rounded-md border-0 bg-transparent p-2 text-sm data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
              >
                <item.icon aria-hidden="true" className="size-4" />
                <span className="sr-only sm:not-sr-only">{item.label}</span>
              </RadioGroupCard>
            ))}
          </RadioGroup>
        </CardHeader>
        <CardContent className="grid min-w-0 items-start gap-6 p-0 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="space-y-5">
            <p className="text-lg font-semibold" aria-live="polite">
              {winner
                ? `Winner: ${winner === "O" ? playerO : playerX}`
                : isDraw
                  ? "Game Draw"
                  : `${playerLabels.current}’s turn`}
            </p>
            <div className="flex justify-center lg:justify-start lg:pl-8">
              <div className="grid w-full max-w-80 grid-cols-3 sm:max-w-md gap-2 sm:gap-3">
                {board.map((value, index) => (
                  <button
                    key={index}
                    onClick={() => handleBoxClick(index)}
                    disabled={!!value || !!winner || isDraw || isLoading}
                    aria-label={
                      value
                        ? `Cell ${index + 1}: ${value}`
                        : `Play cell ${index + 1}`
                    }
                    className={cn(
                      "flex aspect-square cursor-pointer items-center justify-center rounded-xl border border-border bg-background text-6xl font-semibold transition-colors hover:border-ring hover:bg-accent sm:text-7xl",
                      "disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0",
                      value === "O" && "text-[#8d9c76] dark:text-[#bfc8aa]",
                      value === "X" && "text-foreground",
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <details
            open={!isMobile || historyExpanded}
            onToggle={(event) => {
              if (isMobile) setHistoryExpanded(event.currentTarget.open);
            }}
            className="min-w-0 space-y-3 self-stretch"
          >
            <summary className="min-h-10 cursor-pointer py-2 font-medium lg:pointer-events-none lg:list-none">
              Move History ({moveHistory.length})
            </summary>
            {moveHistory.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                <Square className="size-5" />
                Your moves will appear here.
              </div>
            ) : (
              <div className="max-h-[480px] flex-1 divide-y overflow-y-auto pr-1 text-sm">
                {moveHistory.map((move, idx) => (
                  <div
                    key={move.id}
                    className="flex items-start gap-2 py-3"
                    title={new Date(move.at).toLocaleString()}
                  >
                    <span className="tabular-nums text-muted-foreground">
                      {moveHistory.length - idx}.
                    </span>
                    <span className="min-w-0 break-words">
                      <span className="font-medium">{move.playerName}</span>
                      {" — "}
                      {
                        [
                          "Top left",
                          "Top middle",
                          "Top right",
                          "Middle left",
                          "Center",
                          "Middle right",
                          "Bottom left",
                          "Bottom middle",
                          "Bottom right",
                        ][move.cell]
                      }
                    </span>
                  </div>
                ))}
              </div>
            )}
          </details>
        </CardContent>
      </Card>

      <GameSetupSheet
        open={showSetupSheet}
        onOpenChange={setShowSetupSheet}
        title="Set Up Tic Tac Toe"
        footer={
          <GameSetupFooter
            onCancel={() => setShowSetupSheet(false)}
            onConfirm={() => {
              void (setupPath === "online"
                ? createOnlineRoom()
                : startSession(
                    setupPath === "computer" ? "vs_computer" : "local_pvp",
                    names,
                  ));
            }}
            label={
              setupPath === "online"
                ? "Create room"
                : setupPath === "computer"
                  ? "Play computer"
                  : "Start local match"
            }
            pending={isLoading || creatingRoom}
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
                  description: "Play a solo round.",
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
            <section className="space-y-5 space-y-2">
              <div className="space-y-2">
                <Label htmlFor="tic-online-name">Your display name</Label>
                <Input
                  id="tic-online-name"
                  value={onlineName}
                  onChange={(event) => setOnlineName(event.target.value)}
                />
              </div>
              <div className="space-y-2 border-t border-border/70 pt-4">
                <Label htmlFor="tic-room-code">Already have a room?</Label>
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <Input
                    id="tic-room-code"
                    value={joinCode}
                    onChange={(event) =>
                      setJoinCode(event.target.value.toUpperCase())
                    }
                    placeholder="Room code"
                    maxLength={10}
                  />
                  <GameAction
                    icon={LogIn}
                    label="Join room"
                    onClick={joinOnlineRoom}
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
                    ? "You play as O. The computer takes X."
                    : "Choose the names shown during this match."}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tic-player-o">Player O</Label>
                  <Input
                    id="tic-player-o"
                    value={names.O}
                    onChange={(event) =>
                      setNames({ ...names, O: event.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tic-player-x">Player X</Label>
                  <Input
                    id="tic-player-x"
                    value={names.X}
                    onChange={(event) =>
                      setNames({ ...names, X: event.target.value })
                    }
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
