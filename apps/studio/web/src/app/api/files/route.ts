import { queryData } from "@/lib/file-manager/data";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  DirectoryOperationError,
  normalizeDirectoryPath,
  directoryErrorResponse,
} from "@/lib/file-manager/directory-errors";
import {
  listDirectory,
  createDirectoryPath,
} from "@/lib/file-manager/database";

/**
 * GET /api/files
 * List directory contents
 * Query params:
 *   - path: Directory path (default: '/')
 *   - sort: Sort field (name, date, size, type) (default: 'name')
 *   - order: Sort order (asc, desc) (default: 'asc')
 *   - recent: Set to 1 for the latest 30 owned files across folders
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();

    // Get authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    if (searchParams.get("recent") === "1") {
      const { data, error } = await queryData(supabase, "studio.file_entries", {
        select: "id,file_name,display_name,file_path",
        limit: 30,
        filters: [
          ["user_id", "eq", user.id],
          ["is_deleted", "eq", false],
          ["is_directory", "eq", false],
        ],
        order: [
          ["created_at", false],
          ["id", false],
        ],
      });
      if (error)
        throw new DirectoryOperationError(
          error.code,
          "Unable to load recent files.",
        );
      return NextResponse.json(
        { files: data ?? [] },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    // URLSearchParams.get() already decodes the value, so we get the decoded path
    if (searchParams.get("trash") === "1") {
      const path = normalizeDirectoryPath(searchParams.get("path") || "/");
      const sort = searchParams.get("sort") || "name";
      const order = searchParams.get("order") || "asc";
      const columns = {
        name: "file_name",
        date: "deleted_at",
        size: "size_bytes",
        type: "file_type",
      } as const;
      if (!Object.hasOwn(columns, sort) || !["asc", "desc"].includes(order))
        return NextResponse.json(
          { error: "Invalid trash sort." },
          { status: 400 },
        );
      let parentId: string | null = null;
      if (path !== "/") {
        const parent = await queryData(supabase, "studio.file_entries", {
          select: "id",
          one: "maybe",
          filters: [
            ["user_id", "eq", user.id],
            ["is_deleted", "eq", true],
            ["is_directory", "eq", true],
            ["file_path", "eq", path],
          ],
        });
        if (parent.error)
          throw new DirectoryOperationError(
            parent.error.code,
            "Unable to open deleted folder.",
          );
        if (!parent.data)
          return NextResponse.json(
            { error: "Deleted folder not found." },
            { status: 404 },
          );
        parentId = parent.data.id;
      }
      const { data, error } = await queryData(supabase, "studio.file_entries", {
        select:
          "id,file_path,file_name,display_name,mime_type,size_bytes,file_type,is_directory,child_count,created_at,updated_at",
        limit: 200,
        filters: [
          ["user_id", "eq", user.id],
          ["is_deleted", "eq", true],
          ...(parentId ? [["parent_id", "eq", parentId] as const] : []),
        ],
        order: [[columns[sort as keyof typeof columns], order === "asc"]],
      });
      if (error)
        throw new DirectoryOperationError(error.code, "Unable to load trash.");
      return NextResponse.json(
        {
          files: data ?? [],
          directoryPath: path,
          count: data?.length ?? 0,
        },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    const directoryPath = normalizeDirectoryPath(
      searchParams.get("path") || "/",
    );

    const sortField = searchParams.get("sort") || "name";
    const sortOrder = searchParams.get("order") || "asc";

    // Validate sort field
    const validSortFields = ["name", "date", "size", "type"];
    if (!validSortFields.includes(sortField)) {
      return NextResponse.json(
        {
          error: `Invalid sort field. Must be one of: ${validSortFields.join(", ")}`,
        },
        { status: 400 },
      );
    }

    // Validate sort order
    if (sortOrder !== "asc" && sortOrder !== "desc") {
      return NextResponse.json(
        { error: "Invalid sort order. Must be 'asc' or 'desc'" },
        { status: 400 },
      );
    }

    // List directory contents
    let files;
    try {
      files = await listDirectory(supabase, user.id, directoryPath);
    } catch (error) {
      if (
        !(error instanceof DirectoryOperationError) ||
        error.code !== "P0002" ||
        directoryPath !== "/"
      )
        throw error;
      await createDirectoryPath(supabase, user.id, "/");
      files = await listDirectory(supabase, user.id, "/");
    }
    if (!files) throw new Error("Missing directory response");

    // Filter out any files/folders that have the same path as the current directory
    // This prevents showing a folder inside itself
    // The Drizzle query already filters by parent_id, but this is a safety check
    files = files.filter((file) => {
      // Normalize paths for comparison (ensure trailing slash)
      const filePath = file.file_path.endsWith("/")
        ? file.file_path
        : file.file_path + "/";
      const dirPath = directoryPath.endsWith("/")
        ? directoryPath
        : directoryPath + "/";
      // File path should NOT equal directory path (can't show folder inside itself)
      return filePath !== dirPath;
    });

    // Sort files
    const sortedFiles = [...files].sort((a, b) => {
      let comparison = 0;

      // Always show directories first
      if (a.is_directory && !b.is_directory) return -1;
      if (!a.is_directory && b.is_directory) return 1;

      switch (sortField) {
        case "name":
          comparison = (a.display_name || a.file_name).localeCompare(
            b.display_name || b.file_name,
          );
          break;
        case "date":
          comparison =
            new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
          break;
        case "size":
          comparison = (a.size_bytes || 0) - (b.size_bytes || 0);
          break;
        case "type":
          comparison = a.file_type.localeCompare(b.file_type);
          break;
      }

      return sortOrder === "asc" ? comparison : -comparison;
    });

    return NextResponse.json({
      files: sortedFiles,
      directoryPath,
      count: sortedFiles.length,
    });
  } catch (error) {
    const failure = directoryErrorResponse(error);
    return NextResponse.json(
      { error: failure.error },
      { status: failure.status },
    );
  }
}
