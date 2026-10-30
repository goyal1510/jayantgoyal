import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { createDatabase } from "@jayantgoyal/database/node";
import { mutateFinance } from "../../apps/studio/web/src/lib/finance/save";
import { mutateBoard } from "../../apps/studio/web/src/lib/scratchpad/save";
import { queryData as fileData } from "../../apps/studio/web/src/lib/file-manager/data";
import { withUserDatabase } from "../../packages/web/auth/src/database";

type Client = Parameters<typeof mutateFinance>[0];
/** Test former trigger invariants through actual product mutations, including denied writes. */
export async function verifyIntegrity(
  owner: ReturnType<typeof createDatabase>,
  client: Client,
  actor: string,
) {
  const bank = randomUUID(),
    expense = randomUUID(),
    child = randomUUID();
  assert.equal(
    await mutateFinance(client, actor, {
      action: "account.save",
      client_id: bank,
      name: "Integrity bank",
      kind: "bank",
      opening_minor: "0",
    }),
    null,
  );
  for (const [id, parent, name] of [
    [expense, null, "Parent"],
    [child, expense, "Child"],
  ])
    assert.equal(
      await mutateFinance(client, actor, {
        action: "category.save",
        client_id: id,
        name,
        kind: "expense",
        parent_id: parent,
      }),
      null,
    );
  assert.equal(
    (
      await mutateFinance(client, actor, {
        action: "category.save",
        id: expense,
        name: "Parent",
        kind: "expense",
        parent_id: child,
      })
    )?.code,
    "22023",
  );
  assert.equal(
    (
      await mutateFinance(client, actor, {
        action: "category.save",
        id: expense,
        name: "Parent",
        kind: "income",
      })
    )?.code,
    "22023",
  );
  assert.equal(
    await mutateFinance(client, actor, {
      action: "category.archive",
      id: expense,
      archived: true,
    }),
    null,
  );
  assert.equal(
    (
      await mutateFinance(client, actor, {
        action: "record.save",
        account_id: bank,
        category_id: child,
        kind: "expense",
        amount_minor: "10",
        occurred_on: "2026-10-01",
      })
    )?.code,
    "22023",
  );
  assert.equal(
    (
      await mutateFinance(client, actor, {
        action: "settings.save",
        currency: "EUR",
      })
    )?.code,
    "22023",
  );
  const invalid = await fileData(client, "studio.file_entries", {
    operation: "insert",
    values: {
      user_id: actor,
      bucket_id: "studio-files",
      file_path: "/invalid-mime",
      file_name: "invalid",
      mime_type: "invalid/type",
      file_type: "other",
      is_directory: false,
      is_deleted: false,
    },
  });
  assert.equal(invalid.error?.code, "P0001");
  const [board] = await owner.db.execute(
    sql`select id from studio.scratchpad_boards where user_id=${actor}::uuid and is_default`,
  );
  assert.ok(board);
  assert.equal(
    (await mutateBoard(client, actor, { action: "board.delete", id: board.id }))
      .error?.code,
    "22023",
  );
  const statuses = await owner.db.execute(
    sql`select id from studio.scratchpad_statuses where board_id=${board.id}::uuid`,
  );
  // A separate empty board avoids card FK restrictions while testing the last-status guard.
  const created = await mutateBoard(client, actor, {
    action: "board.create",
    name: "Status protection",
  });
  assert.equal(created.error, null);
  const empty = await owner.db.execute(
    sql`select id from studio.scratchpad_statuses where board_id=${created.data}::uuid order by position`,
  );
  for (const status of empty.slice(1))
    assert.equal(
      (
        await mutateBoard(client, actor, {
          action: "status.delete",
          id: status.id,
        })
      ).error,
      null,
    );
  assert.equal(
    (
      await mutateBoard(client, actor, {
        action: "status.delete",
        id: empty[0]!.id,
      })
    ).error?.code,
    "22023",
  );
  assert.ok(statuses.length);
  if (process.env.DB_TEST_WITHOUT_FUNCTIONS === "1") {
    await assert.rejects(
      withUserDatabase("studio", client, (tx) =>
        tx.execute(
          sql`update studio.finance_accounts set name='Bypass' where id=${bank}::uuid`,
        ),
      ),
      { code: "42501" },
    );
  }
  // Leave the aggregate fixtures unchanged.
  await owner.db.execute(
    sql`delete from studio.finance_categories where id in (${expense}::uuid,${child}::uuid)`,
  );
  await owner.db.execute(
    sql`delete from studio.finance_accounts where id=${bank}::uuid`,
  );
  console.log(
    "Drizzle integrity passed: finance cycles/type/archive/currency, file MIME, protected boards/statuses and browser bypass denial.",
  );
}
