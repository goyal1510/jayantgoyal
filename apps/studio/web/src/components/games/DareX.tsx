"use client";

import { GamePageHeader } from "./game-page-frame";
import { GameAction } from "./game-action";

import { useState } from "react";
import { Check, History, RefreshCcw, Settings, X, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "@jayantgoyal/web-ui/sonner";

import { Card, CardContent } from "@jayantgoyal/web-ui/card";

import type { GameSetupPath } from "@/components/games/game-setup-sheet";
import { useDareX } from "@/components/games/use-dare-x";
import { DareXSetupSheet } from "@/components/games/dare-x-sheets";
import {
  DareXCustomListSheet,
  DareXHistorySheet,
} from "@/components/games/dare-x-history-sheets";
import { createDareXState } from "@/lib/games/dare-x";

export function DareX() {
  const router = useRouter();
  const {
    fileInputRef,
    customDares,
    dareSource,
    setDareSource,
    setPlayers,
    playerCount,
    currentPlayer,
    currentDare,
    history,
    completed,
    newCustomDare,
    setNewCustomDare,
    showSetupSheet,
    setShowSetupSheet,
    showCustomListSheet,
    setShowCustomListSheet,
    showHistorySheet,
    setShowHistorySheet,
    configLocked,
    isSpinning,
    isImporting,
    historyPlayerId,
    setHistoryPlayerId,
    activeDares,
    activePlayers,
    selectedHistoryPlayer,
    spinNextDare,
    resetSession,
    handleStartGame,
    recordAttempt,
    addCustomDare,
    deleteCustomDare,
    handleImport,
    handleExport,
    handleCountChange,
  } = useDareX();
  const [setupPath, setSetupPath] = useState<GameSetupPath>("local");
  const [onlineName, setOnlineName] = useState("Player 1");
  const [joinCode, setJoinCode] = useState("");
  const [creatingRoom, setCreatingRoom] = useState(false);

  const createOnlineRoom = async () => {
    setCreatingRoom(true);
    const response = await fetch("/api/games/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameSlug: "dare-x",
        displayName: onlineName,
        settings: {
          maxPlayers: playerCount,
          initialState: createDareXState({
            dares: activeDares,
            currentSeat: "P1",
            targetRounds: Math.max(playerCount * 3, 6),
          }),
        },
      }),
    });
    setCreatingRoom(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Unable to create Dare X room");
      return;
    }

    const data = await response.json();
    const roomCode = data?.session?.session?.room_code;
    if (typeof roomCode !== "string") {
      toast.error("Room created, but no room code was returned");
      return;
    }

    router.push(`/games/dare-x/room/${roomCode}`);
  };

  const joinOnlineRoom = () => {
    const roomCode = joinCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6,10}$/.test(roomCode)) {
      toast.error("Enter a valid room code");
      return;
    }
    router.push(`/games/dare-x/room/${roomCode}`);
  };

  return (
    <>
      <GamePageHeader
        game="dare-x"
        actions={
          <>
            <GameAction
              icon={Settings}
              label="Setup"
              onClick={() => setShowSetupSheet(true)}
            />
            <GameAction
              icon={RefreshCcw}
              label="New setup"
              onClick={() => resetSession(true)}
            />
            <GameAction
              icon={History}
              label="History"
              onClick={() => setShowHistorySheet(true)}
              disabled={!history.length}
            />
          </>
        }
      />
      <Card className="border-0 bg-transparent shadow-none">
        <CardContent className="space-y-5 p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p>{currentPlayer?.name ?? "Choose Setup to begin"}</p>
            <p className="text-muted-foreground">
              {playerCount} players · {activeDares.length} dares
            </p>
          </div>
          <div className="min-h-32 py-6">
            <p
              className="text-xl font-medium leading-8 sm:text-2xl"
              role="status"
            >
              {isSpinning ? "Getting a dare…" : currentDare}
            </p>
          </div>

          <div className="flex gap-2">
            <GameAction
              icon={Zap}
              label="Get dare"
              variant="default"
              onClick={() => currentPlayer && spinNextDare(currentPlayer.id)}
              disabled={isSpinning || !configLocked}
            />
            <GameAction
              icon={Check}
              label="Done"
              onClick={() => recordAttempt("done")}
              disabled={isSpinning || !configLocked}
            />
            <GameAction
              icon={X}
              label="Not done"
              onClick={() => recordAttempt("not_done")}
              disabled={isSpinning || !configLocked}
            />
          </div>

          <div className="border-t pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium">History</div>
                <div className="text-xs text-muted-foreground">
                  {history.length} record{history.length === 1 ? "" : "s"}
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {activePlayers.map((player) => {
                const doneCount = completed[player.id]?.done.length ?? 0;
                const skippedCount = completed[player.id]?.skipped.length ?? 0;
                return (
                  <div
                    key={player.id}
                    className="flex items-center justify-between gap-3 border-b py-3 text-sm"
                  >
                    <div className="font-medium">{player.name}</div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 rounded-md bg-green-500/10 px-2 py-1 text-green-500">
                        <Check className="h-3.5 w-3.5" />
                        {doneCount} done
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-red-500/10 px-2 py-1 text-red-500">
                        <X className="h-3.5 w-3.5" />
                        {skippedCount} skipped
                      </span>
                    </div>
                  </div>
                );
              })}
              {activePlayers.length === 0 ? (
                <div className="text-xs text-muted-foreground">
                  Add players in setup to track history.
                </div>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <DareXSetupSheet
        open={showSetupSheet}
        onOpenChange={setShowSetupSheet}
        playerCount={playerCount}
        handleCountChange={handleCountChange}
        configLocked={configLocked}
        players={activePlayers}
        setPlayers={setPlayers}
        dareSource={dareSource}
        setDareSource={setDareSource}
        customDares={customDares}
        handleExport={handleExport}
        isImporting={isImporting}
        fileInputRef={fileInputRef}
        handleImport={handleImport}
        newCustomDare={newCustomDare}
        setNewCustomDare={setNewCustomDare}
        addCustomDare={addCustomDare}
        setShowCustomListSheet={setShowCustomListSheet}
        handleStartGame={handleStartGame}
        isSpinning={isSpinning}
        resetSession={resetSession}
        setupPath={setupPath}
        setSetupPath={setSetupPath}
        onlineName={onlineName}
        setOnlineName={setOnlineName}
        joinCode={joinCode}
        setJoinCode={setJoinCode}
        creatingRoom={creatingRoom}
        createOnlineRoom={createOnlineRoom}
        joinOnlineRoom={joinOnlineRoom}
        canCreateOnlineRoom={activeDares.length > 0}
      />

      <DareXCustomListSheet
        open={showCustomListSheet}
        onOpenChange={setShowCustomListSheet}
        customDares={customDares}
        deleteCustomDare={deleteCustomDare}
        configLocked={configLocked}
      />

      <DareXHistorySheet
        open={showHistorySheet}
        onOpenChange={setShowHistorySheet}
        historyPlayerId={historyPlayerId}
        setHistoryPlayerId={setHistoryPlayerId}
        players={activePlayers}
        selectedHistoryPlayer={selectedHistoryPlayer}
        completed={completed}
        history={history}
      />
    </>
  );
}
