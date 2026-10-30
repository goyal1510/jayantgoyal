import "server-only";
import { and, desc, eq, gte, lt, or, inArray, ilike, sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import { selectedColumns, jsonRows } from "@jayantgoyal/database";
import {
  studioFinanceSettings as settings,
  studioFinanceTransactions as records,
  studioFinanceBudgets as budgets,
} from "@jayantgoyal/database/schema";
import { withUserDatabase } from "@jayantgoyal/web-auth/database";
import { optionalUuid } from "@/lib/workspaces/validation";
import { categorySubtree } from "./categories";
import type { FinanceCategory } from "./types";

/** Existing overview RPC stays authoritative; SQL filtering/count/paging stays in PG. */
export function readFinance(
  client: SupabaseClient,
  userId: string,
  q: URLSearchParams,
  period: string,
  page: number,
) {
  return withUserDatabase("studio", client, async (tx, id) => {
    if (userId !== id) throw new Error("Unauthorized");
    const [overview] = await tx
      .select({
        data: sql<{
          categories: FinanceCategory[];
          accounts: unknown[];
        }>`studio.finance_overview(${period}::date)`,
      })
      .from(sql`(select 1) as root`);
    if (!overview) throw new Error("Finance is unavailable.");
    const nextMonth = new Date(period);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    const account = optionalUuid(q.get("account")),
      category = optionalUuid(q.get("category")),
      search = q.get("q")?.trim();
    if (search && search.length > 120) throw new Error("Search is too long.");
    const filter = and(
      eq(records.user_id, id),
      gte(records.occurred_on, period),
      lt(records.occurred_on, nextMonth.toISOString().slice(0, 10)),
      account
        ? or(
            eq(records.account_id, account),
            eq(records.destination_id, account),
          )
        : undefined,
      category
        ? inArray(
            records.category_id,
            categorySubtree(category, overview.data.categories),
          )
        : undefined,
      search
        ? ilike(records.note, `%${search.replace(/[\\%_]/g, "\\$&")}%`)
        : undefined,
    );
    const [data] = await tx
      .select({
        settings: jsonRows(
          tx
            .select(
              selectedColumns(
                settings,
                "currency,show_decimals,default_account_id,default_view,date_format",
              ),
            )
            .from(settings)
            .where(eq(settings.user_id, id)),
        ),
        records: jsonRows(
          tx
            .select(
              selectedColumns(
                records,
                "id,kind,account_id,destination_id,category_id,amount_minor,occurred_on,note",
              ),
            )
            .from(records)
            .where(filter)
            .orderBy(
              desc(records.occurred_on),
              desc(records.created_at),
              desc(records.id),
            )
            .limit(100)
            .offset((page - 1) * 100),
        ),
        budgets: jsonRows(
          tx
            .select(
              selectedColumns(
                budgets,
                "id,month,kind,category_id,amount_minor",
              ),
            )
            .from(budgets)
            .where(and(eq(budgets.user_id, id), eq(budgets.month, period))),
        ),
        total: sql<number>`(select count(*)::integer from ${records} where ${filter})`,
      })
      .from(sql`(select 1) as root`);
    return {
      ...overview.data,
      settings: data!.settings[0] ?? {
        currency: "INR",
        show_decimals: true,
        default_account_id: null,
      },
      records: data!.records,
      budgets: data!.budgets,
      total: data!.total,
      page,
    };
  });
}
