import { isSameOriginMutation } from "@/lib/http/mutation-origin";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedRequestUserId } from "@/lib/auth/verified-request-user";
import { choice } from "@/lib/workspaces/validation";
import { workspacePreferences } from "@/lib/workspaces/preferences";
export async function GET(request: NextRequest) {
  try {
    const client = await createSupabaseServerClient();
    const userId = await getVerifiedRequestUserId(request, client);
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const surface = choice(request.nextUrl.searchParams.get("surface"), [
      "files",
      "scratchpad",
    ]);
    const { data, error } = await client
      .schema("studio")
      .from("workspace_preferences")
      .select("preferences")
      .eq("user_id", userId)
      .eq("surface", surface)
      .maybeSingle();
    if (error)
      return NextResponse.json(
        { error: "Unable to load preferences." },
        { status: 503 },
      );
    return NextResponse.json(
      { preferences: data?.preferences ?? {} },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid preference request." },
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
    const body = await request.json();
    const surface = choice(body.surface, ["files", "scratchpad"]);
    const preferences = workspacePreferences(surface, body.preferences);
    if (surface === "scratchpad" && preferences.selected_board) {
      const { data, error } = await client
        .schema("studio")
        .from("scratchpad_boards")
        .select("id")
        .eq("id", preferences.selected_board)
        .eq("user_id", userId)
        .maybeSingle();
      if (error || !data)
        return NextResponse.json(
          { error: "Board not available." },
          { status: 400 },
        );
    }
    const { error } = await client
      .schema("studio")
      .from("workspace_preferences")
      .upsert({ user_id: userId, surface, preferences });
    if (error)
      return NextResponse.json(
        { error: "Unable to save preferences." },
        { status: 403 },
      );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Invalid preferences." },
      { status: 400 },
    );
  }
}
