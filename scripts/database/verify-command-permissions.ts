import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { createDatabase, createRlsDatabase } from "@jayantgoyal/database/node";
import { changeAdminAccess } from "../../packages/web/auth/src/access-data";
import { recordGameAction } from "../../apps/studio/web/src/lib/database/games";

type Client = Parameters<typeof changeAdminAccess>[0];
/** Create/update/delete capabilities remain independent, including roles without user-list access. */
export async function verifyAccessCapabilities(
  owner: ReturnType<typeof createDatabase>,
  client: Client,
  actor: string,
  target: string,
) {
  const args = {
    p_actor_user_id: actor,
    p_target_user_id: target,
    p_role_key: "admin.viewer",
  };
  const caps = async (action: string) => {
    await owner.db.execute(
      sql`delete from iam.role_capabilities where role_key='admin.full_access' and capability_key like 'admin.users.%'`,
    );
    await owner.db.execute(
      sql`insert into iam.role_capabilities(role_key,capability_key) values('admin.full_access',${`admin.users.${action}`})`,
    );
  };
  await caps("create");
  assert.equal((await changeAdminAccess(client, "grant", args)).error, null);
  assert.equal(
    (await changeAdminAccess(client, "grant", args)).error?.code,
    "42501",
  );
  assert.equal(
    (await changeAdminAccess(client, "revoke", args)).error?.code,
    "42501",
  );
  await caps("update");
  assert.equal((await changeAdminAccess(client, "grant", args)).error, null);
  await caps("delete");
  assert.equal((await changeAdminAccess(client, "revoke", args)).error, null);
  assert.equal(
    (await changeAdminAccess(client, "grant", args)).error?.code,
    "42501",
  );
  console.log(
    "Independent Admin create/update/delete permissions passed without read capability.",
  );
}

/** Separate database connections prove the session lock, rather than a one-connection app queue. */
export async function verifyGameConcurrency(
  url: string,
  actor: string,
  session: string,
  participant: string,
) {
  const runtime = createRlsDatabase({
    connectionString: url,
    product: "studio",
    maxConnections: 2,
  });
  const args = {
    p_actor_user_id: actor,
    p_session_id: session,
    p_participant_id: participant,
    p_move_number: 2,
    p_move_payload: { cell: 1 },
    p_resulting_state: { board: ["X", "X"] },
    p_next_turn_participant_id: participant,
    p_winner_participant_id: null,
    p_session_status: "active",
    p_completed_at: null,
  };
  try {
    const attempts = await Promise.allSettled(
      [0, 1].map(() =>
        runtime.run(
          { sub: actor, role: "authenticated" },
          (tx) => recordGameAction(tx, actor, args),
          true,
        ),
      ),
    );
    assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
    const failure = attempts.find(
      (r) => r.status === "rejected",
    ) as PromiseRejectedResult;
    assert.equal(failure.reason.code, "P0001");
    // Failure after the move insert must roll back that insert as well.
    await assert.rejects(
      runtime.run(
        { sub: actor, role: "authenticated" },
        (tx) =>
          recordGameAction(tx, actor, {
            ...args,
            p_move_number: 3,
            p_session_status: "invalid",
          }),
        true,
      ),
    );
    const rows = await runtime.run(
      { sub: actor, role: "authenticated" },
      (tx) =>
        tx.execute(
          sql`select count(*)::int as n from studio.game_session_moves where session_id=${session}::uuid`,
        ),
      true,
    );
    assert.equal(rows[0]!.n, 2);
    const completed = await runtime.run(
      { sub: actor, role: "authenticated" },
      (tx) =>
        recordGameAction(tx, actor, {
          ...args,
          p_move_number: 3,
          p_session_status: "completed",
          p_completed_at: new Date().toISOString(),
          p_winner_participant_id: participant,
          p_result_outcome: "win",
          p_result_winner_participant_id: participant,
          p_result_summary: { outcome: "win" },
        }),
      true,
    );
    assert.equal(completed, 3);
    const result = await runtime.run(
      { sub: actor, role: "authenticated" },
      (tx) =>
        tx.execute(
          sql`select outcome,winner_participant_id from studio.game_session_results where session_id=${session}::uuid`,
        ),
      true,
    );
    assert.equal(result[0]!.outcome, "win");
    assert.equal(result[0]!.winner_participant_id, participant);
    console.log(
      "Two-connection game locking and late game-write rollback passed.",
    );
  } finally {
    await runtime.close();
  }
}
