import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import {
  withUserDatabase,
  withBackendDatabase,
} from "../../packages/web/auth/src/database";
import { runStudioCommand } from "../../apps/studio/web/src/lib/database/commands";

type Client = Parameters<typeof runStudioCommand>[0];
type Card = {
  id: string;
  updated_at: string;
  due_date: string;
  due_time: string | null;
  due_timezone: string | null;
};
/** Preserve tag/deadline replacement, FK ownership and protected board invariants. */
export async function verifyScratchpad(client: Client, denied: Client) {
  const board = await runStudioCommand<string>(
    client,
    "studio.create_scratchpad_board",
    { p_name: "Tag fixture" },
  );
  const other = await runStudioCommand<string>(
    client,
    "studio.create_scratchpad_board",
    { p_name: "Other tag fixture" },
  );
  assert.equal(board.error, null);
  assert.equal(other.error, null);
  const { status, tags, otherTag } = await withBackendDatabase(
    "studio",
    client,
    async (tx) => {
      const [status] = await tx.execute(
        sql`select id from studio.scratchpad_statuses where board_id=${board.data}::uuid limit 1`,
      );
      const tags = await tx.execute(
        sql`insert into studio.scratchpad_tags(user_id,board_id,name) values(auth.uid(),${board.data}::uuid,'Personal'),(auth.uid(),${board.data}::uuid,'Urgent') returning id`,
      );
      const [otherTag] = await tx.execute(
        sql`insert into studio.scratchpad_tags(user_id,board_id,name) values(auth.uid(),${other.data}::uuid,'Other') returning id`,
      );
      return {
        status: status!.id,
        tags: tags.map((t) => t.id),
        otherTag: otherTag!.id,
      };
    },
  );
  const args = {
    p_id: null,
    p_board_id: board.data,
    p_status_id: status,
    p_title: "Tags",
    p_content: "",
    p_entry_type: "text",
    p_language: null,
    p_position: 0,
    p_expected: null,
    p_links: [],
    p_files: [],
    p_tags: [...tags, tags[0]],
    p_due_date: "2026-10-20",
    p_due_time: "09:30",
    p_due_timezone: "Asia/Kolkata",
  };
  const saved = await runStudioCommand<Card>(
    client,
    "studio.save_scratchpad_card",
    args,
  );
  assert.equal(saved.error, null);
  assert.equal(saved.data!.due_date, "2026-10-20");
  assert.equal(saved.data!.due_time, "09:30:00");
  assert.equal(saved.data!.due_timezone, "Asia/Kolkata");
  const tagCount = () =>
    withUserDatabase(
      "studio",
      client,
      async (tx) =>
        (
          await tx.execute(
            sql`select count(*)::int as n from studio.scratchpad_card_tags where entry_id=${saved.data!.id}::uuid`,
          )
        )[0]!.n,
    );
  assert.equal(await tagCount(), 2);
  const updated = await runStudioCommand<Card>(
    client,
    "studio.save_scratchpad_card",
    {
      ...args,
      p_id: saved.data!.id,
      p_expected: saved.data!.updated_at,
      p_tags: [tags[1]],
      p_due_time: null,
      p_due_timezone: null,
    },
  );
  assert.equal(updated.error, null);
  assert.equal(updated.data!.due_time, null);
  assert.equal(await tagCount(), 1);
  for (const invalid of [
    { p_tags: [otherTag] },
    { p_due_date: null },
    { p_due_timezone: "Mars/Time" },
  ]) {
    assert.equal(
      (
        await runStudioCommand(client, "studio.save_scratchpad_card", {
          ...args,
          p_id: updated.data!.id,
          p_expected: updated.data!.updated_at,
          ...invalid,
        })
      ).error?.code,
      "22023",
    );
  }
  assert.equal(await tagCount(), 1);
  await assert.rejects(
    withUserDatabase("studio", client, (tx) =>
      tx.execute(
        sql`insert into studio.scratchpad_card_tags(user_id,board_id,entry_id,tag_id) values(auth.uid(),${board.data}::uuid,${saved.data!.id}::uuid,${otherTag}::uuid)`,
      ),
    ),
  );
  await assert.rejects(
    withUserDatabase("studio", client, (tx) =>
      tx.execute(
        sql`delete from studio.scratchpad_statuses where id=${status}::uuid`,
      ),
    ),
  );
  const hidden = await withUserDatabase("studio", denied, (tx) =>
    tx.execute(
      sql`select id from studio.scratchpad_tags where board_id=${board.data}::uuid`,
    ),
  );
  assert.equal(hidden.length, 0);
  await withBackendDatabase("studio", client, (tx) =>
    tx.execute(
      sql`delete from studio.scratchpad_tags where id=${tags[1]}::uuid`,
    ),
  );
  assert.equal(await tagCount(), 0);
  const remaining = await withUserDatabase("studio", client, (tx) =>
    tx.execute(
      sql`select id from studio.scratchpad_entries where id=${saved.data!.id}::uuid`,
    ),
  );
  assert.equal(remaining.length, 1);
  await assert.rejects(
    withUserDatabase("studio", client, (tx) =>
      tx.execute(
        sql`delete from studio.scratchpad_boards where is_default and user_id=auth.uid()`,
      ),
    ),
  );
  console.log(
    "Scratchpad tags, due dates/time zones, atomic replacement, owner FKs and protected structure passed.",
  );
}
