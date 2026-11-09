import type { Metadata } from "next";
import { ScratchpadPage } from "@/components/scratchpad/scratchpad-page";

export const metadata: Metadata = {
  title: "Sync Scratchpad",
  robots: { index: false, follow: false },
  description:
    "Personal Kanban boards for notes, tasks, code, links, and documents.",
};

export default async function ScratchpadRoute({
  searchParams,
}: {
  searchParams: Promise<{
    board?: string | string[];
    card?: string | string[];
  }>;
}) {
  const { board, card } = await searchParams;
  const initialBoard = typeof board === "string" ? board : undefined;
  const initialCard = typeof card === "string" ? card : undefined;
  return (
    <ScratchpadPage
      key={`${initialBoard ?? ""}:${initialCard ?? ""}`}
      initialBoard={initialBoard}
      initialCard={initialCard}
    />
  );
}
