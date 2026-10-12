import { isSameOriginMutation } from "@/lib/http/mutation-origin";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedRequestUserId } from "@/lib/auth/verified-request-user";
import { mutateFinance } from "@/lib/finance/save";
import { month } from "@/lib/finance/validation";
import { optionalUuid } from "@/lib/workspaces/validation";
import { categorySubtree } from "@/lib/finance/categories";
import type { FinanceCategory } from "@/lib/finance/types";

function failure(error: { code?: string; message?: string } | null) {
  const status =
    error?.code === "42501"
      ? 403
      : error?.code === "23505"
        ? 409
        : error?.code === "PGRST116"
          ? 404
          : error?.code === "22023" || error?.code?.startsWith("23")
            ? 400
            : 503;
  return NextResponse.json(
    {
      error:
        status === 403
          ? "You do not have permission for this action."
          : status === 409
            ? "This item already exists. Refresh to check the saved data."
            : status === 400 && error?.code === "22023"
              ? error.message
              : status === 400
                ? "These values conflict with your accounts or categories."
                : status === 404
                  ? "Item not found."
                  : "Finance is unavailable. Please try again later.",
    },
    { status },
  );
}
export async function GET(request: NextRequest) {
  try {
    const client = await createSupabaseServerClient();
    const userId = await getVerifiedRequestUserId(request, client);
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const q = request.nextUrl.searchParams;
    const period = month(q.get("month"));
    const page = Math.max(1, Math.min(100000, Number(q.get("page")) || 1));
    if (!Number.isInteger(page)) throw new Error("Invalid page.");
    const nextMonth = new Date(period);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    const overview = await client
      .schema("studio")
      .rpc("finance_overview", { p_month: period });
    if (overview.error) return failure(overview.error);
    const settings = await client
      .schema("studio")
      .from("finance_settings")
      .select(
        "currency,show_decimals,default_account_id,default_view,date_format",
      )
      .eq("user_id", userId)
      .maybeSingle();
    if (settings.error) return failure(settings.error);
    let records = client
      .schema("studio")
      .from("finance_transactions")
      .select(
        "id,kind,account_id,destination_id,category_id,amount_minor,occurred_on,note",
        { count: "exact" },
      )
      .eq("user_id", userId)
      .gte("occurred_on", period)
      .lt("occurred_on", nextMonth.toISOString().slice(0, 10));
    const account = optionalUuid(q.get("account"));
    if (account)
      records = records.or(
        `account_id.eq.${account},destination_id.eq.${account}`,
      );
    const category = optionalUuid(q.get("category"));
    if (category)
      records = records.in(
        "category_id",
        categorySubtree(
          category,
          overview.data.categories as FinanceCategory[],
        ),
      );
    const search = q.get("q")?.trim();
    if (search) {
      if (search.length > 120) throw new Error("Search is too long.");
      records = records.ilike("note", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
    }
    const [list, budgets] = await Promise.all([
      records
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range((page - 1) * 100, page * 100 - 1),
      client
        .schema("studio")
        .from("finance_budgets")
        .select("id,month,kind,category_id,amount_minor")
        .eq("user_id", userId)
        .eq("month", period),
    ]);
    if (list.error || budgets.error)
      return failure(list.error ?? budgets.error);
    return NextResponse.json(
      {
        ...overview.data,
        settings: settings.data ?? {
          currency: "INR",
          show_decimals: true,
          default_account_id: null,
        },
        records: list.data ?? [],
        budgets: budgets.data ?? [],
        total: list.count ?? 0,
        page,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to load finance.",
      },
      { status: 400 },
    );
  }
}
export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginMutation(request))
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const client = await createSupabaseServerClient();
    const userId = await getVerifiedRequestUserId(request, client);
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new Error("Invalid request.");
    const error = await mutateFinance(
      client,
      userId,
      body as Record<string, unknown>,
    );
    if (error) return failure(error);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to save finance.",
      },
      { status: 400 },
    );
  }
}
