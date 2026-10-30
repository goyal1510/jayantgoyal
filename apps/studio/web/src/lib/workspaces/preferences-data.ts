import "server-only";
import { and, eq } from "drizzle-orm";
import {
  studioWorkspacePreferences as prefs,
  studioScratchpadBoards as boards,
} from "@jayantgoyal/database/schema";
import type { DatabaseTransaction } from "@jayantgoyal/database";

export async function readPreferences(
  tx: DatabaseTransaction,
  userId: string,
  surface: string,
) {
  const [row] = await tx
    .select({ preferences: prefs.preferences })
    .from(prefs)
    .where(and(eq(prefs.user_id, userId), eq(prefs.surface, surface)));
  return row?.preferences ?? {};
}

/** Board ownership validation and preference upsert share one RLS transaction. */
export async function savePreferences(
  tx: DatabaseTransaction,
  userId: string,
  surface: string,
  preferences: Record<string, unknown>,
) {
  if (surface === "scratchpad" && preferences.selected_board) {
    const [board] = await tx
      .select({ id: boards.id })
      .from(boards)
      .where(
        and(
          eq(boards.id, String(preferences.selected_board)),
          eq(boards.user_id, userId),
        ),
      );
    if (!board) return { boardUnavailable: true };
  }
  await tx
    .insert(prefs)
    .values({ user_id: userId, surface, preferences })
    .onConflictDoUpdate({
      target: [prefs.user_id, prefs.surface],
      set: { preferences },
    });
  return { boardUnavailable: false };
}
