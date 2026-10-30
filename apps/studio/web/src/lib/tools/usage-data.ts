import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import {
  studioToolFavorites as favorites,
  studioToolHistory as history,
} from "@jayantgoyal/database/schema";
import { withUserDatabase } from "@jayantgoyal/web-auth/database";
import { databaseFailure } from "@/lib/workspaces/database";

type Client = Parameters<typeof withUserDatabase>[1];
export async function readFavorites(client: Client) {
  try {
    const data = await withUserDatabase("studio", client, (tx, id) =>
      tx
        .select({ tool_id: favorites.tool_id })
        .from(favorites)
        .where(eq(favorites.user_id, id))
        .orderBy(asc(favorites.created_at)),
    );
    return { data, error: null };
  } catch (error) {
    return { data: null, error: databaseFailure(error) };
  }
}

/** Atomic increments preserve concurrent visits; every branch retains tools RLS. */
export async function mutateToolUsage(
  client: Client,
  action:
    | "record-history"
    | "add-favorite"
    | "remove-favorite"
    | "remove-history"
    | "clear-history",
  toolId?: string,
) {
  try {
    await withUserDatabase("studio", client, async (tx, id) => {
      if (action === "record-history") {
        await tx
          .insert(history)
          .values({
            user_id: id,
            tool_id: toolId!,
            visit_count: 1,
            visited_at: new Date().toISOString(),
          })
          .onConflictDoUpdate({
            target: [history.user_id, history.tool_id],
            set: {
              visit_count: sql`${history.visit_count}+1`,
              visited_at: new Date().toISOString(),
            },
          });
      } else if (action === "add-favorite") {
        await tx
          .insert(favorites)
          .values({ user_id: id, tool_id: toolId! })
          .onConflictDoNothing({
            target: [favorites.user_id, favorites.tool_id],
          });
      } else if (action === "remove-favorite") {
        await tx
          .delete(favorites)
          .where(
            and(eq(favorites.user_id, id), eq(favorites.tool_id, toolId!)),
          );
      } else {
        await tx
          .delete(history)
          .where(
            and(
              eq(history.user_id, id),
              action === "remove-history"
                ? eq(history.tool_id, toolId!)
                : undefined,
            ),
          );
      }
    });
    return { error: null };
  } catch (error) {
    return { error: databaseFailure(error) };
  }
}
