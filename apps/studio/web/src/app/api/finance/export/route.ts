import { runStudioCommand as callData } from "@/lib/database/commands";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedRequestUserId } from "@/lib/auth/verified-request-user";

/** Exports all owned finance rows in one bounded, consistent database snapshot; never silently truncates a backup. */
export async function GET(request: NextRequest) {
  try {
    const client = await createSupabaseServerClient();
    const userId = await getVerifiedRequestUserId(request, client);
    if (!userId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { data: collections, error } = await callData(
      client,
      "studio.finance_backup",
      {},
    );
    if (error)
      return NextResponse.json(
        {
          error:
            error.code === "54000"
              ? "This export is too large. Export filtered record pages instead."
              : "Unable to export your finance data.",
        },
        { status: error.code === "54000" ? 413 : 503 },
      );
    return NextResponse.json(
      {
        format: "studio-finance-v1",
        exported_at: new Date().toISOString(),
        collections,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
          "Content-Disposition":
            "attachment; filename=studio-finance-backup.json",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to export your finance data." },
      { status: 500 },
    );
  }
}
