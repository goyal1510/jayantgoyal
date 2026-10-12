import { isSameOriginMutation } from "@/lib/http/mutation-origin";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { allTools } from "@/lib/tools/tools";

const validToolIds = new Set(allTools.map((tool) => tool.id));

function isValidToolId(toolId: unknown): toolId is string {
  return typeof toolId === "string" && validToolIds.has(toolId);
}

async function getAuthedClient() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  return { supabase, user: error ? null : user };
}

export async function GET() {
  try {
    const { supabase, user } = await getAuthedClient();

    if (!user) {
      return NextResponse.json({
        authenticated: false,
        favoriteToolIds: [],
        history: [],
      });
    }

    const { data: favorites, error } = await supabase
      .schema("studio")
      .from("tool_favorites")
      .select("tool_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });
    if (error)
      return NextResponse.json(
        { error: "Unable to fetch favorites." },
        { status: 500 },
      );
    return NextResponse.json(
      {
        authenticated: true,
        userId: user.id,
        favoriteToolIds:
          favorites
            ?.map((row) => row.tool_id)
            .filter((id) => validToolIds.has(id)) ?? [],
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Error in GET /api/tools/usage:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginMutation(request)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { supabase, user } = await getAuthedClient();

    if (!user) {
      return NextResponse.json({ ok: false, authenticated: false });
    }

    const body = (await request.json()) as {
      action?: unknown;
      toolId?: unknown;
    };
    const action = body.action;
    const toolId = body.toolId;

    if (!isValidToolId(toolId)) {
      return NextResponse.json({ error: "Invalid tool id." }, { status: 400 });
    }

    if (action === "record-history") {
      const { data: existingHistory, error: historyError } = await supabase
        .schema("studio")
        .from("tool_history")
        .select("visit_count")
        .eq("user_id", user.id)
        .eq("tool_id", toolId)
        .maybeSingle();

      if (historyError)
        return NextResponse.json(
          { error: "Unable to read tool history." },
          { status: 500 },
        );
      const { error } = await supabase
        .schema("studio")
        .from("tool_history")
        .upsert(
          {
            user_id: user.id,
            tool_id: toolId,
            visited_at: new Date().toISOString(),
            visit_count:
              typeof existingHistory?.visit_count === "number"
                ? existingHistory.visit_count + 1
                : 1,
          },
          {
            onConflict: "user_id,tool_id",
          },
        );

      if (error) {
        console.error("Error recording tool history:", error);
        return NextResponse.json(
          { error: "Unable to record tool history." },
          { status: 500 },
        );
      }

      return NextResponse.json({ ok: true });
    }

    if (action === "add-favorite") {
      const { error } = await supabase
        .schema("studio")
        .from("tool_favorites")
        .upsert(
          {
            user_id: user.id,
            tool_id: toolId,
          },
          {
            onConflict: "user_id,tool_id",
            ignoreDuplicates: true,
          },
        );

      if (error) {
        console.error("Error adding tool favorite:", error);
        return NextResponse.json(
          { error: "Unable to add favorite." },
          { status: 500 },
        );
      }

      return NextResponse.json({ ok: true });
    }

    if (action === "remove-favorite") {
      const { error } = await supabase
        .schema("studio")
        .from("tool_favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("tool_id", toolId);

      if (error) {
        console.error("Error removing tool favorite:", error);
        return NextResponse.json(
          { error: "Unable to remove favorite." },
          { status: 500 },
        );
      }

      return NextResponse.json({ ok: true });
    }

    if (action === "remove-history") {
      const { error } = await supabase
        .schema("studio")
        .from("tool_history")
        .delete()
        .eq("user_id", user.id)
        .eq("tool_id", toolId);

      if (error) {
        console.error("Error removing tool history:", error);
        return NextResponse.json(
          { error: "Unable to remove history item." },
          { status: 500 },
        );
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (error) {
    console.error("Error in POST /api/tools/usage:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isSameOriginMutation(request)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { supabase, user } = await getAuthedClient();

    if (!user) {
      return NextResponse.json({ ok: false, authenticated: false });
    }

    const { error } = await supabase
      .schema("studio")
      .from("tool_history")
      .delete()
      .eq("user_id", user.id);

    if (error) {
      console.error("Error clearing tool history:", error);
      return NextResponse.json(
        { error: "Unable to clear history." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error in DELETE /api/tools/usage:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
