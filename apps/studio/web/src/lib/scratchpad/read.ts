import type { SupabaseClient } from "@supabase/supabase-js";
import { optionalUuid } from "@/lib/workspaces/validation";

/** Fetches an owned page; failed secondary queries never become an empty workspace. */
export async function readBoard(
  client: SupabaseClient,
  userId: string,
  q: URLSearchParams,
) {
  const db = client.schema("studio");
  const boards = await db
    .from("scratchpad_boards")
    .select("id,name,is_default")
    .eq("user_id", userId)
    .order("created_at");
  if (boards.error) throw boards.error;
  const prefs = await db
    .from("workspace_preferences")
    .select("preferences")
    .eq("user_id", userId)
    .eq("surface", "scratchpad")
    .maybeSingle();
  if (prefs.error) throw prefs.error;
  const requested = optionalUuid(q.get("board"));
  const saved = prefs.data?.preferences?.selected_board;
  const boardId =
    requested ??
    boards.data.find((b) => b.id === saved)?.id ??
    boards.data.find((b) => b.is_default)?.id ??
    boards.data[0]?.id ??
    null;
  if (boardId && !boards.data.some((b) => b.id === boardId))
    throw new Error("Board not found.");
  const page = Number(q.get("page") ?? 1);
  if (!Number.isInteger(page) || page < 1 || page > 100000)
    throw new Error("Invalid page.");
  const base = {
    userId,
    boards: boards.data,
    boardId,
    preferences: prefs.data?.preferences ?? {},
    page,
  };
  if (!boardId)
    return {
      ...base,
      statuses: [],
      tags: [],
      cardTags: [],
      cards: [],
      links: [],
      attachments: [],
      files: [],
      total: 0,
    };
  const settingsOnly = q.get("settings") === "1";
  let cards = db
    .from("scratchpad_entries")
    .select(
      "id,board_id,status_id,due_date,due_time,due_timezone,title,content,entry_type,language,position,archived,created_at,updated_at",
      { count: "exact" },
    )
    .eq("user_id", userId)
    .eq("board_id", boardId)
    .eq("archived", q.get("archived") === "1");
  const search = q.get("q")?.trim();
  if (search) {
    if (search.length > 120) throw new Error("Search is too long.");
    cards = cards.ilike("title", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  }
  const [statuses, tags, list, files] = await Promise.all([
    db
      .from("scratchpad_statuses")
      .select("id,board_id,name,color,position")
      .eq("user_id", userId)
      .eq("board_id", boardId)
      .order("position")
      .order("id"),
    db
      .from("scratchpad_tags")
      .select("id,board_id,name,color,icon,position")
      .eq("user_id", userId)
      .eq("board_id", boardId)
      .order("position")
      .order("id"),
    settingsOnly
      ? Promise.resolve({ data: [], count: 0, error: null })
      : cards
          .order("position")
          .order("created_at", { ascending: false })
          .order("id")
          .range((page - 1) * 100, page * 100 - 1),
    settingsOnly
      ? Promise.resolve({ data: [], error: null })
      : db
          .from("file_entries")
          .select(
            "id,file_path,file_name,display_name,mime_type,size_bytes,file_type,is_directory,child_count,created_at,updated_at",
          )
          .eq("user_id", userId)
          .eq("is_deleted", false)
          .eq("is_directory", false)
          .order("created_at", { ascending: false })
          .limit(200),
  ]);
  for (const result of [statuses, tags, list, files])
    if (result.error) throw result.error;
  const ids = list.data!.map((c) => c.id);
  let links: unknown[] = [],
    attachments: unknown[] = [],
    cardTags: unknown[] = [];
  if (ids.length) {
    const [l, a, t] = await Promise.all([
      db
        .from("scratchpad_links")
        .select("entry_id,url")
        .eq("user_id", userId)
        .in("entry_id", ids),
      db
        .from("scratchpad_attachments")
        .select(
          "entry_id,file_id,file:file_entries(id,file_path,file_name,display_name,mime_type,size_bytes,file_type,is_directory,child_count,created_at,updated_at,is_deleted)",
        )
        .eq("user_id", userId)
        .in("entry_id", ids),
      db
        .from("scratchpad_card_tags")
        .select("entry_id,tag_id")
        .eq("user_id", userId)
        .in("entry_id", ids),
    ]);
    if (l.error || a.error || t.error) throw l.error ?? a.error ?? t.error;
    cardTags = t.data ?? [];
    links = l.data ?? [];
    attachments = (a.data ?? []).map((item) => ({
      ...item,
      file:
        item.file &&
        (item.file as unknown as { is_deleted: boolean }).is_deleted
          ? null
          : item.file,
    }));
  }
  return {
    ...base,
    statuses: statuses.data,
    tags: tags.data,
    cardTags,
    cards: list.data,
    links,
    attachments,
    files: files.data,
    total: list.count ?? 0,
  };
}
