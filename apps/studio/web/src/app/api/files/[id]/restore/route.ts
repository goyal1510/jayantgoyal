import { runStudioCommand as callData } from "@/lib/database/commands";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  DirectoryOperationError,
  directoryErrorResponse,
} from "@/lib/file-manager/directory-errors";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await params;
    if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id))
      return NextResponse.json({ error: "Invalid file ID." }, { status: 400 });
    const { data, error } = await callData(supabase, "studio.restore_file", {
      p_file_id: id,
    });
    if (error)
      throw new DirectoryOperationError(error.code, "Restoration failed.");
    return NextResponse.json({ success: data === true });
  } catch (error) {
    const failure = directoryErrorResponse(error);
    return NextResponse.json(
      { error: failure.error },
      { status: failure.status },
    );
  }
}
