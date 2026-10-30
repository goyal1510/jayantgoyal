import { verifyScratchpad } from "./verify-scratchpad";
import { verifyAccessCapabilities } from "./verify-command-permissions";
import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { createDatabase } from "@jayantgoyal/database/node";
import { runStudioCommand } from "../../apps/studio/web/src/lib/database/commands";
import { consumeRateLimit } from "../../apps/portfolio/web/src/lib/contact/rate-limit-data";
import { saveSectionPresentation } from "../../apps/admin/web/src/lib/database/section-presentation";
import { changeAdminAccess } from "../../packages/web/auth/src/access-data";
import { withUserDatabase } from "../../packages/web/auth/src/database";

type Client = Parameters<typeof runStudioCommand>[0];
/** Failure-path tests use real RLS and prove earlier writes roll back with late failures. */
export async function verifyTransactionEdges(
  owner: ReturnType<typeof createDatabase>,
  client: Client,
  denied: Client,
  actor: string,
  target: string,
  use: (product: string) => void,
) {
  use("studio");
  await verifyScratchpad(client, denied);
  const board = await runStudioCommand<string>(
    client,
    "studio.create_scratchpad_board",
    { p_name: "Rollback fixture" },
  );
  assert.equal(board.error, null);
  const [status] = await owner.db.execute(
    sql`select id from studio.scratchpad_statuses where board_id=${board.data}::uuid limit 1`,
  );
  const card = {
    p_id: null,
    p_board_id: board.data,
    p_status_id: status!.id,
    p_title: "Original",
    p_content: "",
    p_entry_type: "text",
    p_language: null,
    p_position: 0,
    p_expected: null,
    p_links: ["https://example.invalid/old"],
    p_files: [],
    p_tags: [],
    p_due_date: null,
    p_due_time: null,
    p_due_timezone: null,
  };
  const created = await runStudioCommand<{ id: string; updated_at: string }>(
    client,
    "studio.save_scratchpad_card",
    card,
  );
  assert.equal(created.error, null);
  const update = {
    ...card,
    p_id: created.data!.id,
    p_expected: created.data!.updated_at,
    p_title: "Updated",
  };
  const invalid = await runStudioCommand(
    client,
    "studio.save_scratchpad_card",
    {
      ...update,
      p_files: [target],
    },
  );
  assert.equal(invalid.error?.code, "22023");
  const [unchanged] = await owner.db.execute(
    sql`select title from studio.scratchpad_entries where id=${created.data!.id}::uuid`,
  );
  assert.equal(
    unchanged!.title,
    "Original",
    "Late attachment failure rolls back the card write",
  );
  const race = await Promise.all([
    runStudioCommand(client, "studio.save_scratchpad_card", update),
    runStudioCommand(client, "studio.save_scratchpad_card", update),
  ]);
  assert.equal(race.filter((r) => !r.error).length, 1);
  assert.equal(race.find((r) => r.error)?.error?.code, "40001");
  assert.ok(
    (await runStudioCommand(denied, "studio.save_scratchpad_card", update))
      .error,
  );
  const directory = await runStudioCommand<string>(
    client,
    "studio.create_directory_path",
    { p_user_id: actor, p_directory_path: "/collision/child/" },
  );
  const [parent] = await owner.db.execute(
    sql`select parent_id from studio.file_entries where id=${directory.data}::uuid`,
  );
  assert.equal(
    (
      await runStudioCommand(client, "studio.soft_delete_file", {
        p_user_id: actor,
        p_file_id: parent!.parent_id,
      })
    ).data,
    true,
  );
  assert.equal(
    (
      await runStudioCommand(client, "studio.restore_file", {
        p_file_id: parent!.parent_id,
      })
    ).data,
    true,
  );
  const [restored] = await owner.db.execute(
    sql`select is_deleted from studio.file_entries where id=${directory.data}::uuid`,
  );
  assert.equal(restored!.is_deleted, false);
  const [count] = await owner.db.execute(
    sql`select child_count from studio.file_entries where id=${parent!.parent_id}::uuid`,
  );
  assert.equal(count!.child_count, 1);
  assert.equal(
    (
      await runStudioCommand(client, "studio.soft_delete_file", {
        p_user_id: actor,
        p_file_id: parent!.parent_id,
      })
    ).data,
    true,
  );
  assert.equal(
    (
      await runStudioCommand(denied, "studio.restore_file", {
        p_file_id: parent!.parent_id,
      })
    ).error?.code,
    "P0002",
  );
  assert.equal(
    (
      await runStudioCommand(client, "studio.create_directory_path", {
        p_user_id: actor,
        p_directory_path: "/collision/",
      })
    ).error,
    null,
  );
  assert.equal(
    (
      await runStudioCommand(client, "studio.restore_file", {
        p_file_id: directory.data,
      })
    ).error?.code,
    "23505",
  );
  const [deleted] = await owner.db.execute(
    sql`select is_deleted from studio.file_entries where id=${directory.data}::uuid`,
  );
  assert.equal(
    deleted!.is_deleted,
    true,
    "Restore conflict must not restore only part of the subtree",
  );
  await assert.rejects(
    withUserDatabase("studio", client, (tx) =>
      tx.execute(
        sql`insert into studio.game_session_moves(session_id,participant_id,move_number,move_payload) values(${actor}::uuid,${actor}::uuid,1,'{}')`,
      ),
    ),
  );

  use("admin");
  const presentation = {
    p_section_key: "engineering",
    p_copy: {
      eyebrow: "Test",
      headline: "Original",
      labels: {},
      is_visible: true,
    },
    p_navigation: null as unknown,
  };
  assert.equal(
    (await saveSectionPresentation(client, presentation)).error,
    null,
  );
  const badNavigation = await saveSectionPresentation(client, {
    ...presentation,
    p_copy: { ...presentation.p_copy, headline: "Must roll back" },
    p_navigation: { label: null, sort_order: 1, is_visible: true },
  });
  assert.ok(badNavigation.error);
  assert.equal(
    (
      await owner.db.execute(
        sql`select headline from portfolio.section_content where section_key='engineering'`,
      )
    )[0]!.headline,
    "Original",
  );
  assert.equal(
    (await saveSectionPresentation(denied, presentation)).error?.code,
    "42501",
  );
  assert.equal(
    (
      await changeAdminAccess(client, "grant", {
        p_actor_user_id: actor,
        p_target_user_id: actor,
        p_role_key: "admin.viewer",
      })
    ).error?.code,
    "22023",
  );
  assert.equal(
    (
      await changeAdminAccess(client, "grant", {
        p_actor_user_id: actor,
        p_target_user_id: "00000000-0000-4000-8000-000000000099",
        p_role_key: "admin.viewer",
      })
    ).error?.code,
    "P0002",
  );
  await assert.rejects(
    withUserDatabase("admin", client, (tx) =>
      tx.execute(
        sql`update iam.product_memberships set status='active' where user_id=${target}::uuid`,
      ),
    ),
  );
  const [audit] = await owner.db.execute(
    sql`select count(*)::int as n from iam.access_audit_events`,
  );
  // A last-step audit failure must roll back the grant and role assignment.
  await owner.db.execute(
    sql`alter table iam.access_audit_events add constraint test_audit_failure check (subject_key <> 'admin.viewer') not valid`,
  );
  try {
    assert.equal(
      (
        await changeAdminAccess(client, "grant", {
          p_actor_user_id: actor,
          p_target_user_id: target,
          p_role_key: "admin.viewer",
        })
      ).error?.code,
      "23514",
    );
    assert.equal(
      (
        await owner.db.execute(
          sql`select status from iam.product_memberships where product_key='admin' and user_id=${target}::uuid`,
        )
      )[0]?.status,
      "revoked",
    );
    assert.equal(
      (
        await owner.db.execute(
          sql`select count(*)::int as n from iam.access_audit_events`,
        )
      )[0]!.n,
      audit!.n,
    );
  } finally {
    await owner.db.execute(
      sql`alter table iam.access_audit_events drop constraint test_audit_failure`,
    );
  }

  await verifyAccessCapabilities(owner, client, actor, target);
  use("portfolio");
  const key = "a".repeat(64);
  const burst = await Promise.all(
    Array.from({ length: 12 }, () => consumeRateLimit(key)),
  );
  assert.equal(burst.filter((r) => r.data === true).length, 5);
  assert.equal(burst.filter((r) => r.error).length, 0);
  assert.equal(
    (
      await owner.db.execute(
        sql`select attempts from portfolio.contact_rate_limits where key_hash=${key}`,
      )
    )[0]!.attempts,
    6,
  );
  await owner.db.execute(
    sql`update portfolio.contact_rate_limits set reset_at=now()-interval '1 second' where key_hash=${key}`,
  );
  assert.equal((await consumeRateLimit(key)).data, true);
  assert.equal((await consumeRateLimit("invalid")).error?.code, "P0001");
  console.log(
    "Transaction edge cases passed: stale-edit concurrency, late-failure rollback, restore collisions, denied browser writes, self/missing-target checks, audit rollback, rate-limit burst and expiry.",
  );
}
