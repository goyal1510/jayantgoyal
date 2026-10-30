import { expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mutateBoard } from "./save";
const { callMock } = vi.hoisted(() => ({ callMock: vi.fn() }));
vi.mock("@/lib/database/commands", () => ({ runStudioCommand: callMock }));
const id = "00000000-0000-4000-8000-000000000001";
const card = {
  action: "card.save",
  board_id: id,
  status_id: id,
  title: "Task",
  content: "",
  entry_type: "text",
  position: 0,
  links: [],
  files: [],
  tags: [],
};
function client() {
  const rpc = callMock
    .mockReset()
    .mockResolvedValue({ data: { id }, error: null });
  return { rpc, db: { schema: () => ({ rpc }) } as unknown as SupabaseClient };
}
it("atomically sends card and owned attachment identifiers to the invoker RPC", async () => {
  const { rpc, db } = client();
  await mutateBoard(db, "owner", {
    ...card,
    files: [id, id],
    tags: [id, id],
    due_date: "2026-10-20",
    due_time: "09:30",
    due_timezone: "Asia/Kolkata",
    links: ["https://example.com", "https://example.com/"],
  });
  expect(rpc).toHaveBeenCalledWith(
    db,
    "studio.save_scratchpad_card",
    expect.objectContaining({
      p_id: null,
      p_board_id: id,
      p_files: [id],
      p_tags: [id],
      p_due_date: "2026-10-20",
      p_due_time: "09:30",
      p_due_timezone: "Asia/Kolkata",
      p_links: ["https://example.com/"],
      p_content: "",
    }),
  );
});
it("rejects unsafe links before external I/O", async () => {
  for (const url of [
    "javascript:alert(1)",
    "https://user:secret@example.com",
    "file:///tmp/a",
  ]) {
    const { rpc, db } = client();
    await expect(
      mutateBoard(db, "owner", { ...card, links: [url] }),
    ).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  }
});
it("requires a version before updating an existing card", async () => {
  const { rpc, db } = client();
  await expect(mutateBoard(db, "owner", { ...card, id })).rejects.toThrow(
    "Reload",
  );
  expect(rpc).not.toHaveBeenCalled();
});
it("bounds card content and child collections", async () => {
  for (const values of [
    { content: "x".repeat(100001) },
    { links: Array(21).fill("https://example.com") },
    { files: Array(21).fill(id) },
    { tags: Array(21).fill(id) },
    { due_time: "12:00" },
  ]) {
    const { rpc, db } = client();
    await expect(
      mutateBoard(db, "owner", { ...card, ...values }),
    ).rejects.toThrow();
    expect(rpc).not.toHaveBeenCalled();
  }
});
