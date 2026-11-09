import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { and, asc, desc, eq, ilike, inArray, sql } from "drizzle-orm";
import { selectedColumns, jsonRows, jsonObject } from "@jayantgoyal/database";
import { withUserDatabase } from "@jayantgoyal/web-auth/database";
import {
  studioScratchpadBoards as boards,
  studioWorkspacePreferences as prefs,
  studioScratchpadEntries as cards,
  studioScratchpadStatuses as statuses,
  studioScratchpadTags as tags,
  studioScratchpadCardTags as cardTags,
  studioScratchpadLinks as links,
  studioScratchpadAttachments as attachments,
  studioFileEntries as files,
} from "@jayantgoyal/database/schema";
import { optionalUuid } from "@/lib/workspaces/validation";

const fileFields =
  "id,file_path,file_name,display_name,mime_type,size_bytes,file_type,is_directory,child_count,created_at,updated_at";

/** An owner-scoped transaction loads the page and its bounded relations. */
export function readBoard(
  client: SupabaseClient,
  userId: string,
  q: URLSearchParams,
) {
  return withUserDatabase("studio", client, async (tx, id) => {
    if (userId !== id) throw new Error("Unauthorized");
    const [initial] = await tx
      .select({
        boards: jsonRows<{ id: string; name: string; is_default: boolean }>(
          tx
            .select({
              id: boards.id,
              name: boards.name,
              is_default: boards.is_default,
            })
            .from(boards)
            .where(eq(boards.user_id, id))
            .orderBy(asc(boards.created_at)),
        ),
        preferences: jsonRows<{ preferences: Record<string, unknown> }>(
          tx
            .select({ preferences: prefs.preferences })
            .from(prefs)
            .where(and(eq(prefs.user_id, id), eq(prefs.surface, "scratchpad"))),
        ),
      })
      .from(sql`(select 1) as root`);
    if (!initial) throw new Error("Unable to load boards.");
    const preferences = initial.preferences[0]?.preferences ?? {};
    const requested = optionalUuid(q.get("board"));
    const boardId =
      requested ??
      initial.boards.find((b) => b.id === preferences.selected_board)?.id ??
      initial.boards.find((b) => b.is_default)?.id ??
      initial.boards[0]?.id ??
      null;
    if (boardId && !initial.boards.some((b) => b.id === boardId))
      throw new Error("Board not found.");
    const page = Number(q.get("page") ?? 1);
    if (!Number.isInteger(page) || page < 1 || page > 100000)
      throw new Error("Invalid page.");
    const base = {
      userId: id,
      boards: initial.boards,
      boardId,
      preferences,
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
    const settingsOnly = q.get("settings") === "1",
      search = q.get("q")?.trim();
    if (search && search.length > 120) throw new Error("Search is too long.");
    const cardId = optionalUuid(q.get("card"));
    const ownerBoard = and(
      eq(cards.user_id, id),
      eq(cards.board_id, boardId),
      cardId
        ? eq(cards.id, cardId)
        : eq(cards.archived, q.get("archived") === "1"),
      search
        ? ilike(cards.title, `%${search.replace(/[\\%_]/g, "\\$&")}%`)
        : undefined,
    );
    const cardQuery = tx
      .select(
        selectedColumns(
          cards,
          "id,board_id,status_id,due_date,due_time,due_timezone,title,content,entry_type,language,position,archived,created_at,updated_at",
        ),
      )
      .from(cards)
      .where(ownerBoard)
      .orderBy(asc(cards.position), desc(cards.created_at), asc(cards.id))
      .limit(100)
      .offset((page - 1) * 100);
    const [data] = await tx
      .select({
        statuses: jsonRows(
          tx
            .select(
              selectedColumns(statuses, "id,board_id,name,color,position"),
            )
            .from(statuses)
            .where(
              and(eq(statuses.user_id, id), eq(statuses.board_id, boardId)),
            )
            .orderBy(asc(statuses.position), asc(statuses.id)),
        ),
        tags: jsonRows(
          tx
            .select(
              selectedColumns(tags, "id,board_id,name,color,icon,position"),
            )
            .from(tags)
            .where(and(eq(tags.user_id, id), eq(tags.board_id, boardId)))
            .orderBy(asc(tags.position), asc(tags.id)),
        ),
        cards: settingsOnly
          ? sql<{ id: string }[]>`'[]'::jsonb`
          : jsonRows<{ id: string }>(cardQuery),
        files: settingsOnly
          ? sql<unknown[]>`'[]'::jsonb`
          : jsonRows(
              tx
                .select(selectedColumns(files, fileFields))
                .from(files)
                .where(
                  and(
                    eq(files.user_id, id),
                    eq(files.is_deleted, false),
                    eq(files.is_directory, false),
                  ),
                )
                .orderBy(desc(files.created_at))
                .limit(200),
            ),
        total: settingsOnly
          ? sql<number>`0`
          : sql<number>`(select count(*)::integer from ${cards} where ${ownerBoard})`,
      })
      .from(sql`(select 1) as root`);
    if (!data) throw new Error("Unable to load board.");
    const ids = data.cards.map((c) => c.id);
    if (!ids.length)
      return { ...base, ...data, cardTags: [], links: [], attachments: [] };
    const [related] = await tx
      .select({
        links: jsonRows(
          tx
            .select({ entry_id: links.entry_id, url: links.url })
            .from(links)
            .where(and(eq(links.user_id, id), inArray(links.entry_id, ids))),
        ),
        cardTags: jsonRows(
          tx
            .select({ entry_id: cardTags.entry_id, tag_id: cardTags.tag_id })
            .from(cardTags)
            .where(
              and(eq(cardTags.user_id, id), inArray(cardTags.entry_id, ids)),
            ),
        ),
        attachments: jsonRows(
          tx
            .select({
              entry_id: attachments.entry_id,
              file_id: attachments.file_id,
              file: sql`case when ${files.id} is null then null else ${jsonObject(files, fileFields + ",is_deleted")} end`.as(
                "file",
              ),
            })
            .from(attachments)
            .leftJoin(
              files,
              and(
                eq(files.id, attachments.file_id),
                eq(files.is_deleted, false),
              ),
            )
            .where(
              and(
                eq(attachments.user_id, id),
                inArray(attachments.entry_id, ids),
              ),
            ),
        ),
      })
      .from(sql`(select 1) as root`);
    return { ...base, ...data, ...related };
  });
}
