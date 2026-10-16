import { isSameOriginMutation } from "@/lib/http/mutation-origin";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedRequestUserId } from "@/lib/auth/verified-request-user";
import { readBoard } from "@/lib/scratchpad/read";
import { mutateBoard } from "@/lib/scratchpad/save";
function failure(error: unknown) {
  const e = error as { code?: string; message?: string };
  const status =
    e.code === "42501"
      ? 403
      : e.code === "40001" || e.code === "PGRST116"
        ? 409
        : e.code === "23503" ||
            e.code === "23505" ||
            e.code === "22023" ||
            error instanceof Error
          ? 400
          : 503;
  return NextResponse.json(
    {
      error:
        status === 409
          ? "This card changed on another device. Reload before saving."
          : status === 403
            ? "This action is not assigned to your account."
            : e.code === "23503"
              ? "The selected status, tag or file is unavailable, or the status still contains cards."
              : e.code === "23505"
                ? "This item already exists."
                : status === 400
                  ? (e.message ?? "Invalid board values.")
                  : "The board is unavailable. Please retry.",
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
    return NextResponse.json(
      await readBoard(client, userId, request.nextUrl.searchParams),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return failure(error);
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
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new Error("Invalid request.");
    const result = await mutateBoard(client, userId, body);
    if (result.error) return failure(result.error);
    return NextResponse.json({
      ok: true,
      id: typeof result.data === "string" ? result.data : result.data?.id,
    });
  } catch (error) {
    return failure(error);
  }
}
