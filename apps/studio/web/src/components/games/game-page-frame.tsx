import type { ReactNode } from "react";
import { GAME_META, type GameSlug } from "@/lib/games/config";

/** Keeps the playable surface above the fold instead of repeating catalog artwork. */
export function GamePageFrame({
  game,
  children,
}: {
  game: GameSlug;
  children: ReactNode;
}) {
  return (
    <article
      aria-label={GAME_META[game].name}
      className="mx-auto w-full max-w-6xl space-y-3 sm:space-y-5"
    >
      {children}
    </article>
  );
}

/** Gives each game one title with its own controls in the available header space. */
export function GamePageHeader({
  game,
  actions,
}: {
  game: GameSlug;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="min-w-0 text-xl font-semibold sm:text-2xl tracking-tight">
        {GAME_META[game].name}
      </h1>
      {actions && (
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
