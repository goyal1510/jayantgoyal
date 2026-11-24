"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Copy } from "lucide-react";

import { Button } from "@jayantgoyal/web-ui/button";
import { CardHeader, CardTitle } from "@jayantgoyal/web-ui/card";

import { GAME_META, type GameSlug } from "@/lib/games/config";

export function OnlineRoomHeader({
  game,
  roomCode,
  status,
  onCopyInvite,
  actions,
}: {
  game: GameSlug;
  roomCode: string;
  status: string;
  onCopyInvite: () => void | Promise<void>;
  actions?: ReactNode;
}) {
  const meta = GAME_META[game];

  return (
    <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border/70 p-5 sm:p-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link href={`/games/${game}`} aria-label={`Back to ${meta.name}`}>
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{status}</p>
          <CardTitle className="mt-1 truncate text-xl tracking-[-0.03em]">
            {meta.name}
          </CardTitle>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span className="hidden rounded-lg border border-border/70 bg-background/65 px-3 py-2 font-[family-name:var(--font-ibm-plex-mono)] text-xs font-semibold tracking-[0.12em] sm:inline-flex">
          {roomCode}
        </span>
        {actions}
        <Button
          aria-label="Copy invite"
          title="Copy invite"
          className="min-h-11 min-w-11"
          variant="outline"
          size="sm"
          onClick={onCopyInvite}
        >
          <Copy className="mr-2 size-4" />
          <span className="hidden sm:inline">Copy invite</span>
        </Button>
      </div>
    </CardHeader>
  );
}
