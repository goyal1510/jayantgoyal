import { validateFinanceWrite } from "../finance/integrity";
import { protectScratchpadDelete } from "../scratchpad/integrity";
import "server-only";
import { and, eq, getTableColumns } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { SupabaseClient } from "@supabase/supabase-js";
import { withBackendDatabase } from "@jayantgoyal/web-auth/database";
import {
  studioFinanceAccounts,
  studioFinanceCategories,
  studioFinanceBudgets,
  studioFinanceTransactions,
  studioScratchpadBoards,
  studioScratchpadEntries,
  studioScratchpadStatuses,
  studioScratchpadTags,
} from "@jayantgoyal/database/schema";

const ownedTables = {
  finance_accounts: studioFinanceAccounts,
  finance_categories: studioFinanceCategories,
  finance_budgets: studioFinanceBudgets,
  finance_transactions: studioFinanceTransactions,
  scratchpad_boards: studioScratchpadBoards,
  scratchpad_entries: studioScratchpadEntries,
  scratchpad_statuses: studioScratchpadStatuses,
  scratchpad_tags: studioScratchpadTags,
};

/** Only known SQLSTATEs cross this boundary; driver/query details stay server-side. */
export function databaseFailure(error: unknown): {
  code: string;
  message: string;
} {
  const cause =
    error && typeof error === "object" && "cause" in error
      ? error.cause
      : error;
  const code =
    cause && typeof cause === "object" && "code" in cause
      ? String(cause.code)
      : "XX000";
  return {
    code: /^[0-9A-Z]{5}$/.test(code) ? code : "XX000",
    message: "Unable to complete database operation.",
  };
}

/** Common owner predicates supplement RLS; optimistic concurrency remains explicit. */
export async function writeOwnedRecord(
  client: SupabaseClient,
  tableName: string,
  operation: "insert" | "update" | "delete",
  userId: string,
  values: Record<string, unknown>,
  id?: string | null,
  expected?: string,
) {
  if (!Object.hasOwn(ownedTables, tableName))
    throw new Error("Unsupported workspace table.");
  try {
    return await withBackendDatabase(
      "studio",
      client,
      async (tx, verifiedId) => {
        if (verifiedId !== userId) throw new Error("Unauthorized");
        await validateFinanceWrite(
          tx,
          verifiedId,
          tableName,
          operation,
          values,
          id,
        );
        if (operation === "delete" && id)
          await protectScratchpadDelete(tx, verifiedId, tableName, id);
        const table: PgTable =
            ownedTables[tableName as keyof typeof ownedTables],
          columns = getTableColumns(table);
        const filter = and(
          eq(columns.id!, id!),
          eq(columns.user_id!, verifiedId),
          expected ? eq(columns.updated_at!, expected) : undefined,
        );
        const rows =
          operation === "insert"
            ? await tx
                .insert(table)
                .values({ ...values, user_id: verifiedId })
                .returning({ id: columns.id! })
            : operation === "update"
              ? await tx
                  .update(table)
                  .set(values)
                  .where(filter)
                  .returning({ id: columns.id! })
              : await tx
                  .delete(table)
                  .where(filter)
                  .returning({ id: columns.id! });
        return rows.length === 1
          ? { data: rows[0] as { id: string }, error: null }
          : {
              data: null,
              error: { code: "PGRST116", message: "Item not found." },
            };
      },
    );
  } catch (error) {
    return { data: null, error: databaseFailure(error) };
  }
}
