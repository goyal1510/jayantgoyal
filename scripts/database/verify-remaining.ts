import { verifyIntegrity } from "./verify-integrity";
import { verifyGameConcurrency } from "./verify-command-permissions";
import { verifyAggregates } from "./verify-aggregates";
import { verifyTransactionEdges } from "./verify-transaction-edges";
import { runStudioCommand as callData } from "../../apps/studio/web/src/lib/database/commands";
import { saveSectionPresentation } from "../../apps/admin/web/src/lib/database/section-presentation";
import { changeAdminAccess } from "../../packages/web/auth/src/access-data";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { createDatabase, createRlsDatabase } from "@jayantgoyal/database/node";
import { queryData, backendQueryData } from "../../packages/web/auth/src/data";
import { closeApplicationDatabases } from "../../packages/web/auth/src/database";
import { checkCapability } from "../../packages/web/auth/src/authorization";
import {
  getOnlineSessionBundle,
  recordOnlineGameAction,
} from "../../apps/studio/web/src/lib/games/online-sessions.server";
import {
  createDirectoryPath,
  listDirectory,
} from "../../apps/studio/web/src/lib/file-manager/db-directories";
import {
  createFileRecord,
  deleteFile,
} from "../../apps/studio/web/src/lib/file-manager/db-files";
import { mutateBoard } from "../../apps/studio/web/src/lib/scratchpad/save";
import { withLocalPostgres } from "./local-postgres";
const alice = "00000000-0000-4000-8000-000000000001",
  bob = "00000000-0000-4000-8000-000000000002";
function client(id: string) {
  return {
    auth: {
      getSession: async () => ({
        data: { session: { access_token: "local-fixture" } },
        error: null,
      }),
      getUser: async () => ({ data: { user: { id } }, error: null }),
      getClaims: async () => ({
        data: {
          claims: {
            sub: id,
            role: "authenticated",
            aal: "aal2",
            exp: Date.now() / 1000 + 600,
          },
        },
        error: null,
      }),
    },
  } as unknown as Parameters<typeof queryData>[0];
}
function use(url: string, product: string) {
  const parsed = new URL(url);
  parsed.username = `jg_${product}`;
  process.env.APP_DATABASE_URL = parsed.href;
  return parsed.href;
}
async function main() {
  await withLocalPostgres(async (url, execute) => {
    if (process.argv.includes("--pending"))
      execute(
        readFileSync(
          "supabase/migrations/20261030091112_restricted_backend_database_operations.sql",
          "utf8",
        ),
      );
    execute(
      readFileSync("supabase/tests/studio-workspaces/fixture.sql", "utf8"),
    );
    execute(`
 insert into iam.products(key,name) values ('admin','Admin'),('portfolio','Portfolio'),('auth','Auth');
 insert into iam.roles(key,name,scope_type,product_key) values ('studio.player','Player','product','studio'),('admin.full_access','Admin','product','admin'),('admin.viewer','Viewer','product','admin'),('portfolio.editor','Editor','product','portfolio');
 insert into iam.capabilities(key,product_key,resource,action) values ('studio.games.read','studio','games','read'),('studio.games.play','studio','games','play'),('portfolio.content.update','portfolio','content','update');
 insert into iam.capabilities(key,product_key,resource,action) select 'admin.users.'||a,'admin','users',a from unnest(array['read','create','update','delete']) a;
 insert into iam.role_capabilities(role_key,capability_key) select 'studio.player',key from iam.capabilities where resource='games';
 insert into iam.role_capabilities(role_key,capability_key) select 'admin.full_access',key from iam.capabilities where product_key='admin';
 insert into iam.role_capabilities(role_key,capability_key) values ('portfolio.editor','portfolio.content.update');
 insert into iam.product_memberships(product_key,user_id) values ('admin','${alice}'),('portfolio','${alice}');
 insert into iam.product_role_assignments(product_key,user_id,role_key) values ('admin','${alice}','admin.full_access'),('portfolio','${alice}','portfolio.editor'),('studio','${alice}','studio.player');
 insert into studio.file_type_categories(type_name,display_name,icon,allowed_mime_types,max_size_bytes,can_preview) values ('other','Other','file',array['text/plain'],50000000,false);
 `);
    const owner = createDatabase({ connectionString: url });
    const a = client(alice),
      b = client(bob);
    try {
      if (process.env.DB_TEST_WITHOUT_FUNCTIONS === "1") {
        const [routines] = await owner.db.execute(
          sql`select count(*)::int as n from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('foundation','iam','iam_private','studio','portfolio')`,
        );
        assert.equal(
          routines?.n,
          0,
          "No application database functions may remain",
        );
      }
      const studioUrl = use(url, "studio");
      assert.equal(
        (await checkCapability(a, "studio.games.play")).allowed,
        true,
      );
      assert.equal(
        (await checkCapability(b, "studio.games.play")).allowed,
        false,
      );
      const session = await backendQueryData(a, "studio.game_sessions", {
        operation: "insert",
        values: {
          room_code: "ABC123",
          game_slug: "tic-tac-toe",
          created_by: alice,
          status: "active",
        },
        select: "*",
        one: "single",
      });
      assert.equal(session.error, null, JSON.stringify(session.error));
      assert.ok(session.data);
      const participant = await backendQueryData(
        a,
        "studio.game_session_participants",
        {
          operation: "insert",
          values: {
            session_id: session.data.id,
            user_id: alice,
            display_name: "Fixture",
            seat: "X",
            is_host: true,
          },
          select: "*",
          one: "single",
        },
      );
      assert.equal(participant.error, null, JSON.stringify(participant.error));
      assert.ok(participant.data);
      assert.ok(
        (
          await queryData(a, "studio.game_sessions", {
            operation: "insert",
            values: {
              room_code: "DENIED",
              game_slug: "chess",
              created_by: alice,
            },
          })
        ).error,
      );
      assert.ok(
        (
          await backendQueryData(b, "studio.game_sessions", {
            operation: "insert",
            values: {
              room_code: "DENIED",
              game_slug: "chess",
              created_by: bob,
            },
          })
        ).error,
      );
      const action = {
        actorUserId: alice,
        sessionId: session.data.id,
        participantId: participant.data.id,
        moveNumber: 1,
        movePayload: { cell: 0 },
        resultingState: { board: ["X"] },
        nextTurnParticipantId: participant.data.id,
        winnerParticipantId: null,
        sessionStatus: "active" as const,
        completedAt: null,
      };
      const moves = await Promise.all([
        recordOnlineGameAction(a, action),
        recordOnlineGameAction(a, action),
      ]);
      assert.equal(
        moves.filter((r) => !r.error).length,
        1,
        "Concurrent stale move must not commit twice",
      );
      const bundle = await getOnlineSessionBundle(a, session.data.id);
      assert.equal(bundle?.moves.length, 1);
      assert.equal(
        (await backendQueryData(b, "studio.game_sessions", { select: "*" }))
          .data?.length,
        0,
      );
      assert.ok(
        (await recordOnlineGameAction(b, { ...action, moveNumber: 2 })).error,
        "Spoofed actor must fail",
      );
      const runtime = createRlsDatabase({
        product: "studio",
        connectionString: studioUrl,
      });
      try {
        await assert.rejects(
          runtime.run({ sub: alice, role: "authenticated" }, (tx) =>
            tx.execute(sql`set local role jg_admin`),
          ),
        );
      } finally {
        await runtime.close();
      }
      const directory = await createDirectoryPath(a, alice, "/verify/");
      assert.ok(directory);
      const file = await createFileRecord(a, alice, {
        file_path: "/verify/check.txt",
        file_name: "check.txt",
        display_name: "Check",
        storage_path: `${alice}/check.txt`,
        original_filename: "check.txt",
        mime_type: "text/plain",
        size_bytes: 42,
        file_type: "other",
        parent_id: directory,
      });
      assert.ok(file);
      assert.equal(typeof file.size_bytes, "number");
      assert.equal(file.size_bytes, 42);
      assert.equal((await listDirectory(a, alice, "/verify/"))?.length, 1);
      assert.equal(
        (
          await queryData(b, "studio.file_entries", {
            select: "*",
            filters: [["id", "eq", file.id]],
            one: "maybe",
          })
        ).data,
        null,
      );
      assert.equal(await deleteFile(a, file.id, alice), true);
      assert.equal(
        (
          await callData<boolean>(a, "studio.restore_file", {
            p_file_id: file.id,
          })
        ).data,
        true,
      );
      const board = await mutateBoard(a, alice, {
        action: "board.create",
        name: "Fixture",
      });
      assert.equal(board.error, null);
      assert.equal(typeof board.data, "string");
      const status = await owner.db.execute(
        sql`select id from studio.scratchpad_statuses where board_id=${board.data as string} limit 1`,
      );
      const card = await mutateBoard(a, alice, {
        action: "card.save",
        board_id: board.data,
        status_id: status[0]!.id,
        title: "Fixture",
        content: "JSON and array bindings",
        entry_type: "text",
        position: 0,
        links: ["https://example.invalid"],
        files: [file.id],
        tags: [],
      });
      assert.equal(card.error, null, JSON.stringify(card.error));
      assert.ok(typeof card.data === "object" && card.data?.id);
      assert.equal((await callData(a, "studio.finance_backup")).error, null);
      if (process.argv.includes("--benchmark")) {
        const workflows = [
          [
            "Game session bundle",
            () => getOnlineSessionBundle(a, session.data!.id),
          ],
          ["File directory", () => listDirectory(a, alice, "/verify/")],
          ["Finance export", () => callData(a, "studio.finance_backup")],
          ["Live capability", () => checkCapability(a, "studio.games.play")],
        ] as const;
        for (const [workflow, run] of workflows) {
          const samples: number[] = [];
          for (let i = 0; i < 41; i++) {
            const start = performance.now();
            await run();
            if (i) samples.push(performance.now() - start);
          }
          samples.sort((a, b) => a - b);
          console.log(
            JSON.stringify({
              workflow,
              p50_ms: +samples[19]!.toFixed(2),
              p95_ms: +samples[37]!.toFixed(2),
            }),
          );
        }
        console.log(
          "40 warm local PostgreSQL samples; verified-identity fixture excludes Auth/network latency. No production speed claim.",
        );
      }
      await verifyGameConcurrency(
        studioUrl,
        alice,
        session.data.id,
        participant.data.id,
      );
      // Revocation must take effect even while a connection is reused.
      execute(
        `delete from iam.product_role_assignments where user_id='${alice}' and role_key='studio.player'`,
      );
      assert.equal(
        (await backendQueryData(a, "studio.game_sessions", { select: "*" }))
          .data?.length,
        0,
      );
      use(url, "admin");
      assert.equal(
        (await backendQueryData(a, "iam.profiles", { select: "*" })).data
          ?.length,
        2,
      );
      // Provisioning permits reading the caller's own row, never another profile.
      assert.deepEqual(
        (await backendQueryData(b, "iam.profiles", { select: "user_id" })).data,
        [{ user_id: bob }],
      );
      const presentation = await saveSectionPresentation(a, {
        p_section_key: "home",
        p_copy: {
          eyebrow: "Fixture",
          headline: "Fixture",
          labels: {},
          is_visible: true,
        },
        p_navigation: null,
      });
      assert.equal(
        presentation.error,
        null,
        JSON.stringify(presentation.error),
      );
      assert.equal(
        (
          await changeAdminAccess(a, "grant", {
            p_actor_user_id: alice,
            p_target_user_id: bob,
            p_role_key: "admin.viewer",
          })
        ).error,
        null,
      );
      assert.equal(
        (
          await changeAdminAccess(a, "revoke", {
            p_actor_user_id: alice,
            p_target_user_id: bob,
          })
        ).error,
        null,
      );
      assert.ok(
        (
          await changeAdminAccess(b, "grant", {
            p_actor_user_id: alice,
            p_target_user_id: bob,
            p_role_key: "admin.viewer",
          })
        ).error,
      );
      use(url, "studio");
      await verifyIntegrity(owner, a, alice);
      await verifyAggregates(owner, a, b, (product) => {
        use(url, product);
      });
      await verifyTransactionEdges(owner, a, b, alice, bob, (product) => {
        use(url, product);
      });
      console.log(
        "Remaining workflows passed: games and concurrent moves, file metadata/numeric JSON and atomic directory operations, Scratchpad atomic saves, Finance export, Admin read/presentation/access commands, actor binding, denied roles and live revocation.",
      );
    } finally {
      await owner.close();
      await closeApplicationDatabases();
    }
  });
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
