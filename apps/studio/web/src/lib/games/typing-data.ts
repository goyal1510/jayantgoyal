import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { jsonRows } from "@jayantgoyal/database";
import { studioTypingTestResults as results } from "@jayantgoyal/database/schema";
import { withUserDatabase } from "@jayantgoyal/web-auth/database";
import { databaseFailure } from "@/lib/workspaces/database";

type Client = Parameters<typeof withUserDatabase>[1];
type TypingResult = Omit<typeof results.$inferSelect, "accuracy"> & {
  accuracy: number;
};
type TypingInput = Omit<
  typeof results.$inferInsert,
  "id" | "user_id" | "created_at"
>;

export async function readTypingResults(
  client: Client,
  offset: number,
  limit: number,
) {
  try {
    const data = await withUserDatabase("studio", client, async (tx, id) => {
      const [row] = await tx
        .select({
          items: jsonRows<TypingResult>(
            tx
              .select()
              .from(results)
              .where(eq(results.user_id, id))
              .orderBy(desc(results.created_at))
              .limit(limit)
              .offset(offset),
          ),
          total: sql<number>`(select count(*)::integer from ${results} where ${results.user_id}=${id})`,
        })
        .from(sql`(select 1) as root`);
      return row!;
    });
    return { data: data.items, count: data.total, error: null };
  } catch (error) {
    return { data: null, count: null, error: databaseFailure(error) };
  }
}

export async function saveTypingResult(client: Client, values: TypingInput) {
  try {
    const data = await withUserDatabase("studio", client, async (tx, id) => {
      const [row] = await tx
        .insert(results)
        .values({ ...values, user_id: id })
        .returning({
          result: sql<TypingResult>`to_jsonb(typing_test_results)`,
        });
      return row!.result;
    });
    return { data, error: null };
  } catch (error) {
    return { data: null, error: databaseFailure(error) };
  }
}
