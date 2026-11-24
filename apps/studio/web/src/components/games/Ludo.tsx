"use client";

import { useState } from "react";
import { Loader2, Plus, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "@jayantgoyal/web-ui/sonner";

import { GamePageHeader } from "./game-page-frame";
import { GameAction } from "./game-action";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";

import { createLudoState } from "@/lib/games/ludo";

export function Ludo() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState("");
  const [onlineName, setOnlineName] = useState("Ludo Player");
  const [playerCount, setPlayerCount] = useState(2);
  const [targetTokens, setTargetTokens] = useState(4);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);

  const createRoom = async () => {
    setCreating(true);
    const response = await fetch("/api/games/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameSlug: "ludo",
        displayName: onlineName,
        settings: {
          maxPlayers: playerCount,
          targetTokens,
          initialState: createLudoState(playerCount, targetTokens),
        },
      }),
    });
    setCreating(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Unable to create Ludo room");
      return;
    }

    const data = await response.json();
    const nextRoomCode = data.session?.session?.room_code;
    if (typeof nextRoomCode === "string") {
      router.push(`/games/ludo/room/${nextRoomCode}`);
    }
  };

  const joinRoom = () => {
    const normalized = roomCode.trim().toUpperCase();
    if (!normalized) {
      toast.error("Enter a room code");
      return;
    }

    setJoining(true);
    router.push(`/games/ludo/room/${normalized}`);
  };

  return (
    <>
      <GamePageHeader
        game="ludo"
        actions={
          <GameAction
            type="submit"
            form="ludo-options"
            icon={creating ? Loader2 : Plus}
            label={creating ? "Creating room…" : "Create Ludo room"}
            variant="default"
            disabled={creating}
          />
        }
      />
      <div className="grid max-w-4xl gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
        <form
          id="ludo-options"
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void createRoom();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="ludo-online-name">Your display name</Label>
            <Input
              id="ludo-online-name"
              required
              maxLength={80}
              value={onlineName}
              onChange={(e) => setOnlineName(e.target.value)}
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Players</legend>
            <div className="grid grid-cols-3 gap-2">
              {[2, 3, 4].map((count) => (
                <Button
                  key={count}
                  type="button"
                  className="h-11"
                  variant={playerCount === count ? "secondary" : "outline"}
                  aria-pressed={playerCount === count}
                  onClick={() => setPlayerCount(count)}
                >
                  {count}
                </Button>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Finish target</legend>
            <div className="grid grid-cols-2 gap-2">
              {[1, 4].map((count) => (
                <Button
                  key={count}
                  type="button"
                  className="h-11"
                  variant={targetTokens === count ? "secondary" : "outline"}
                  aria-pressed={targetTokens === count}
                  onClick={() => setTargetTokens(count)}
                >
                  {count === 1 ? "Quick · 1 token" : "Classic · 4 tokens"}
                </Button>
              ))}
            </div>
          </fieldset>
          <p className="text-sm leading-6 text-muted-foreground">
            Create a room, then share its code with the other players.
          </p>
        </form>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            joinRoom();
          }}
        >
          <h2 className="text-base font-semibold">Join A Room</h2>
          <p className="text-sm text-muted-foreground">
            Enter the code shared by the room creator.
          </p>
          <Label htmlFor="ludo-room-code">Room code</Label>
          <div className="flex gap-2">
            <Input
              id="ludo-room-code"
              required
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="Room code"
            />
            <GameAction
              type="submit"
              icon={joining ? Loader2 : LogIn}
              label="Join room"
              disabled={joining}
            />
          </div>
        </form>
      </div>
    </>
  );
}
