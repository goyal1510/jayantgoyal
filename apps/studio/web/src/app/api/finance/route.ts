import { databaseFailure } from "@/lib/workspaces/database";
import { readFinance } from "@/lib/finance/read";
import { isSameOriginMutation } from "@/lib/http/mutation-origin";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedRequestUserId } from "@/lib/auth/verified-request-user";
import { mutateFinance } from "@/lib/finance/save";
import { month } from "@/lib/finance/validation";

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
    let data;
    try {
      data = await readFinance(client, userId, q, period, page);
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        ("cause" in error || "code" in error)
      )
        return failure(databaseFailure(error));
      throw error;
    }
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, no-store" },
    });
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
