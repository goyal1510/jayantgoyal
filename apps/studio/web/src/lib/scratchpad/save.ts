import { runStudioCommand as callData } from "@/lib/database/commands";
import { writeOwnedRecord } from "@/lib/workspaces/database";
import { dueFields } from "./due";
import type { SupabaseClient } from "@supabase/supabase-js";
import { choice, optionalUuid, text, uuid } from "@/lib/workspaces/validation";

function position(value: unknown) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > 2147483647
  )
    throw new Error("Invalid order.");
  return value;
}
function expected(value: unknown) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value)))
    throw new Error("Reload this card before saving.");
  return value;
}
/** Explicit operations retain database owner/capability checks and atomic card saves. */
export async function mutateBoard(
  client: SupabaseClient,
  userId: string,
  body: Record<string, unknown>,
): Promise<{
  data: { id?: string } | string | null;
  error: { code: string; message: string } | null;
}> {
  const action = body.action;
  if (action === "board.create")
    return callData<string>(client, "studio.create_scratchpad_board", {
      p_name: text(body.name),
    });
  if (action === "card.save") {
    const links = body.links,
      files = body.files,
      tags = body.tags;
    if (
      !Array.isArray(links) ||
      links.length > 20 ||
      !Array.isArray(files) ||
      files.length > 20 ||
      !Array.isArray(tags) ||
      tags.length > 20
    )
      throw new Error("Use up to 20 links, files and tags.");
    const urls = [
      ...new Set(
        links.map((value) => {
          const url = new URL(text(value, 2000));
          if (
            !["http:", "https:"].includes(url.protocol) ||
            url.username ||
            url.password
          )
            throw new Error(
              "Links must use HTTP or HTTPS without credentials.",
            );
          return url.href;
        }),
      ),
    ];
    if (typeof body.content !== "string" || body.content.length > 100000)
      throw new Error("Content must fit within 100,000 characters.");
    const id = optionalUuid(body.id);
    const due = dueFields(body);
    return callData<{ id: string }>(client, "studio.save_scratchpad_card", {
      p_id: id ?? optionalUuid(body.client_id),
      p_board_id: uuid(body.board_id),
      p_status_id: uuid(body.status_id),
      p_tags: [...new Set(tags.map(uuid))],
      p_due_date: due.date,
      p_due_time: due.time,
      p_due_timezone: due.timeZone,
      p_title: text(body.title, 140),
      p_content: body.content,
      p_entry_type: choice(body.entry_type, ["text", "code"]),
      p_language: body.language ? text(body.language, 40) : null,
      p_position: position(body.position ?? 0),
      p_expected: id ? expected(body.expected) : null,
      p_links: urls,
      p_files: [...new Set(files.map(uuid))],
    });
  }
  if (action === "card.move" || action === "card.archive") {
    const values =
      action === "card.move"
        ? {
            status_id: uuid(body.status_id),
          }
        : { archived: body.archived === true };
    return writeOwnedRecord(
      client,
      "scratchpad_entries",
      "update",
      userId,
      { ...values, updated_at: new Date().toISOString() },
      uuid(body.id),
      expected(body.expected),
    );
  }
  if (action === "card.delete")
    return writeOwnedRecord(
      client,
      "scratchpad_entries",
      "delete",
      userId,
      {},
      uuid(body.id),
      expected(body.expected),
    );

  const [entity, operation] =
    typeof action === "string" ? action.split(".") : [];
  if (
    !["board", "status", "tag"].includes(entity ?? "") ||
    !["save", "delete"].includes(operation ?? "")
  )
    throw new Error("Unsupported board action.");
  const table =
    entity === "board"
      ? "scratchpad_boards"
      : entity === "status"
        ? "scratchpad_statuses"
        : "scratchpad_tags";
  const id = optionalUuid(body.id);
  if (operation === "delete")
    return writeOwnedRecord(client, table, "delete", userId, {}, uuid(id));
  const values: Record<string, unknown> = { name: text(body.name) };
  if (entity !== "board") {
    values.board_id = uuid(body.board_id);
    values.color = choice(body.color ?? "sage", [
      "sage",
      "blue",
      "lavender",
      "rose",
      "amber",
    ]);
    values.position = position(body.position ?? 0);
    if (entity === "tag") values.icon = text(body.icon ?? "folder", 40);
  }
  if (id) return writeOwnedRecord(client, table, "update", userId, values, id);
  if (entity === "board")
    throw new Error("Use board creation to initialize statuses.");
  return writeOwnedRecord(client, table, "insert", userId, values);
}
