"use client";

import type { Chess } from "chess.js";
import Image from "next/image";
import { cn } from "@jayantgoyal/web-ui/lib/utils";
import { type ChessSquare, type ChessState } from "@/lib/games/chess";

/** Both Chess modes use equal grid tracks; piece content must never size a rank. */
export function ChessBoard({
  chess,
  selected,
  legalTargets,
  onSquareClick,
  orientation = "w",
  disabled = false,
  lastMove,
}: {
  chess: Chess;
  selected: ChessSquare | null;
  legalTargets: Set<string>;
  onSquareClick: (square: ChessSquare) => void;
  orientation?: "w" | "b";
  disabled?: boolean;
  lastMove?: ChessState["lastMove"];
}) {
  const board = chess.board();
  const rows =
    orientation === "w"
      ? board
      : [...board].reverse().map((row) => [...row].reverse());
  return (
    <div
      aria-label="Chess board"
      className="grid aspect-square w-full max-w-[620px] grid-cols-8 grid-rows-8 overflow-hidden rounded-lg border border-stone-800/30"
    >
      {rows.flat().map((piece, index) => {
        const visualRow = Math.floor(index / 8),
          visualCol = index % 8;
        const row = orientation === "w" ? visualRow : 7 - visualRow;
        const col = orientation === "w" ? visualCol : 7 - visualCol;
        const file = "abcdefgh"[col]!,
          rank = String(8 - row);
        const square = `${file}${rank}` as ChessSquare;
        return (
          <button
            key={square}
            type="button"
            disabled={disabled}
            aria-label={square}
            aria-pressed={selected === square}
            onClick={() => onSquareClick(square)}
            className={cn(
              "relative flex aspect-square min-h-0 min-w-0 items-center justify-center p-0 text-3xl leading-none transition-colors sm:text-5xl",
              (row + col) % 2 === 0 ? "bg-[#e8d7b2]" : "bg-[#8b5f3c]",
              selected === square && "ring-4 ring-amber-400 ring-inset",
              (lastMove?.from === square || lastMove?.to === square) &&
                "after:absolute after:inset-0 after:bg-amber-300/25",
              legalTargets.has(square) &&
                "before:absolute before:size-3 before:rounded-full before:bg-emerald-600/80 sm:before:size-4",
            )}
          >
            {piece && (
              <Image
                src={`/games/chess/chessnut/${piece.color}${piece.type.toUpperCase()}.svg`}
                alt=""
                width={80}
                height={80}
                draggable={false}
                className="relative z-10 size-[85%] object-contain"
              />
            )}
            {visualCol === 0 && (
              <span className="absolute left-0.5 top-0.5 text-[9px] font-semibold leading-none text-stone-950/70">
                {rank}
              </span>
            )}
            {visualRow === 7 && (
              <span className="absolute bottom-0.5 right-0.5 text-[9px] font-semibold leading-none text-stone-950/70">
                {file}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
