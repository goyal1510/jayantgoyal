import { createBoard } from "../../apps/studio/web/src/lib/database/scratchpad";
import {
  readFavorites,
  mutateToolUsage,
} from "../../apps/studio/web/src/lib/tools/usage-data";
import {
  readTypingResults,
  saveTypingResult,
} from "../../apps/studio/web/src/lib/games/typing-data";
import assert from "node:assert/strict";
import { benchmarkWorkflows } from "./benchmark";
import { readFileSync } from "node:fs";
import { sql, eq } from "drizzle-orm";
import {
  createDatabase,
  createRlsDatabase,
  type DatabaseIdentity,
} from "@jayantgoyal/database/node";
import {
  studioWorkspacePreferences,
  iamProfiles,
} from "@jayantgoyal/database/schema";
import { withLocalPostgres } from "./local-postgres";
import { closeApplicationDatabases } from "../../packages/web/auth/src/database";
import {
  readOwnProfile,
  updateOwnProfile,
} from "../../packages/web/auth/src/profile-data";
import { readPublicPortfolio } from "../../apps/portfolio/web/src/lib/portfolio/database";
import {
  readPublishedPosts,
  readPublishedPost,
} from "../../apps/portfolio/web/src/lib/blog/database";
import {
  contentOperation,
  readWorkspace,
  readSkillCategories,
} from "../../apps/admin/web/src/lib/content-data";
import {
  readPreferences,
  savePreferences,
} from "../../apps/studio/web/src/lib/workspaces/preferences-data";
import { readBoard } from "../../apps/studio/web/src/lib/scratchpad/read";
import { readFinance } from "../../apps/studio/web/src/lib/finance/read";
import { mutateFinance } from "../../apps/studio/web/src/lib/finance/save";

const alice = "00000000-0000-4000-8000-000000000001";
const bob = "00000000-0000-4000-8000-000000000002";
const identity = (sub: string): DatabaseIdentity => ({
  sub,
  role: "authenticated",
  exp: Math.floor(Date.now() / 1000) + 600,
  aal: "aal2",
});

// Synthetic Auth responses isolate real application repositories and SQL/RLS.
// Signature/live-token failures have separate boundary tests; this is not an Auth server.
function client(sub: string) {
  return {
    auth: {
      getSession: async () => ({
        data: { session: { access_token: "synthetic-local-token" } },
        error: null,
      }),
      getUser: async () => ({ data: { user: { id: sub } }, error: null }),
      getClaims: async () => ({ data: { claims: identity(sub) }, error: null }),
    },
  } as unknown as Parameters<typeof readOwnProfile>[0];
}
function applicationUrl(url: string, product: string) {
  const parsed = new URL(url);
  parsed.username = `jg_${product}`;
  return parsed.toString();
}

async function main() {
  await withLocalPostgres(async (url, execute) => {
    execute(
      readFileSync("supabase/tests/studio-workspaces/fixture.sql", "utf8"),
    );
    execute(`
   insert into iam.products(key,name) values ('portfolio','Portfolio'),('auth','Auth');
   insert into iam.capabilities(key,product_key,resource,action) select 'studio.tools.'||action,'studio','tools',action from unnest(array['read','create','update','delete']) action;
   insert into iam.capabilities(key,product_key,resource,action) select 'studio.typing.'||action,'studio','typing',action from unnest(array['read','create']) action;
   insert into iam.role_capabilities(role_key,capability_key) select 'studio.member',key from iam.capabilities where resource in ('tools','typing');

   insert into iam.product_memberships(product_key,user_id) values ('portfolio','${alice}'),('auth','${alice}'),('auth','${bob}');
   insert into iam.roles(key,name,scope_type,product_key) values ('portfolio.editor','Editor','product','portfolio');
   insert into iam.capabilities(key,product_key,resource,action) select 'portfolio.content.'||action,'portfolio','content',action from unnest(array['read','create','update','delete']) action;
   insert into iam.role_capabilities(role_key,capability_key) select 'portfolio.editor',key from iam.capabilities where product_key='portfolio';
   insert into iam.product_role_assignments(product_key,user_id,role_key) values ('portfolio','${alice}','portfolio.editor');
   insert into portfolio.hero(role,tagline,blurb,headline,current_title,availability,resume_url,github_username,seo_description) values ('Engineer','Products','Build useful products','Clear products','Engineer','Available','/resume.pdf','goyal1510','Engineer portfolio');
   insert into portfolio.about(headline,objective,summary) values ('About','Build','A summary');
   insert into portfolio.contact(email,phone,location) values ('test@example.invalid','000','Test city');
   insert into portfolio.skill_categories(id,title,description) values ('00000000-0000-4000-8000-000000000010','Engineering','Systems');
   insert into portfolio.skills(category_id,name,proficiency,evidence) values ('00000000-0000-4000-8000-000000000010','PostgreSQL','core','Database work');
  `);
    const operator = createDatabase({ connectionString: url });
    const runtime = createRlsDatabase({
      product: "studio",
      connectionString: applicationUrl(url, "studio"),
    });
    const rawRuntime = createDatabase({
      connectionString: applicationUrl(url, "studio"),
    });
    const deniedAdmin = createRlsDatabase({
      product: "admin",
      connectionString: applicationUrl(url, "admin"),
    });
    try {
      // Bare login cannot read private tables or acquire a bypass role.
      await assert.rejects(
        rawRuntime.db.select().from(studioWorkspacePreferences),
      );
      await assert.rejects(rawRuntime.db.execute(sql`set role service_role`));
      const privileged = createRlsDatabase({
        product: "studio",
        connectionString: url,
      });
      try {
        await assert.rejects(privileged.run(identity(alice), async () => null));
      } finally {
        await privileged.close();
      }
      await runtime.run(identity(alice), (tx) =>
        savePreferences(tx, alice, "files", {
          view: "grid",
          sort: "name",
          order: "asc",
        }),
      );
      assert.deepEqual(
        await runtime.run(identity(alice), (tx) =>
          readPreferences(tx, alice, "files"),
        ),
        { view: "grid", sort: "name", order: "asc" },
      );
      assert.deepEqual(
        await runtime.run(identity(bob), (tx) =>
          readPreferences(tx, bob, "files"),
        ),
        {},
      );
      await assert.rejects(
        runtime.run(identity(bob), (tx) =>
          tx
            .insert(studioWorkspacePreferences)
            .values({ user_id: alice, surface: "scratchpad", preferences: {} }),
        ),
      );
      await assert.rejects(
        runtime.run(identity(alice), async (tx) => {
          await tx
            .update(studioWorkspacePreferences)
            .set({ preferences: { view: "list" } })
            .where(eq(studioWorkspacePreferences.user_id, alice));
          throw new Error("rollback");
        }),
      );
      assert.equal(
        (
          (await runtime.run(identity(alice), (tx) =>
            readPreferences(tx, alice, "files"),
          )) as { view: string }
        ).view,
        "grid",
      );
      const [reset] = await rawRuntime.db.execute(
        sql`select current_user as role,nullif(current_setting('request.jwt.claim.sub',true),'') as subject`,
      );
      assert.equal(reset?.role, "jg_studio");
      assert.equal(reset?.subject, null);
      await runtime.run(
        identity(alice),
        (tx) => createBoard(tx, alice, "Test board"),
        true,
      );
      process.env.APP_DATABASE_URL = applicationUrl(url, "studio");
      const board = await readBoard(
        client(alice),
        alice,
        new URLSearchParams(),
      );
      assert.equal(board.boards.length, 1);
      assert.ok(board.statuses.length > 0);
      assert.equal(board.total, 0);
      execute(`
        insert into studio.scratchpad_entries(user_id,board_id,status_id,title,content,entry_type)
        select '${alice}',board_id,id,'Card with attachment','Body','text'
        from studio.scratchpad_statuses where board_id='${board.boardId}' order by position limit 1;
        insert into studio.file_type_categories(type_name,display_name,icon,allowed_mime_types,max_size_bytes,can_preview)
        values ('text','Text','file',array['text/plain'],100000,true);
        insert into studio.file_entries(id,user_id,file_path,file_name,mime_type,file_type,size_bytes,storage_path)
        values ('00000000-0000-4000-8000-000000000020','${alice}','/example.txt','example.txt','text/plain','text',5,'${alice}/example.txt');
        insert into studio.scratchpad_attachments(user_id,entry_id,file_id)
        select '${alice}',id,'00000000-0000-4000-8000-000000000020' from studio.scratchpad_entries where user_id='${alice}';
        insert into studio.scratchpad_links(user_id,entry_id,url)
        select '${alice}',id,'https://example.invalid/' from studio.scratchpad_entries where user_id='${alice}';
      `);
      const populated = await readBoard(
        client(alice),
        alice,
        new URLSearchParams(),
      );
      assert.equal(populated.total, 1);
      const attachment = populated.attachments?.[0] as {
        entry_id: string;
        file_id: string;
        file: { file_name: string; size_bytes: number };
      };
      assert.equal(attachment.file.file_name, "example.txt");
      assert.equal(attachment.file.size_bytes, 5);
      assert.equal(populated.links?.length, 1);
      await runtime.run(
        identity(alice),
        (tx) =>
          tx.execute(
            sql`update studio.file_entries set is_deleted=true,deleted_at=now() where id='00000000-0000-4000-8000-000000000020'`,
          ),
        true,
      );
      const deletedFile = await readBoard(
        client(alice),
        alice,
        new URLSearchParams(),
      );
      assert.equal(
        (deletedFile.attachments?.[0] as { file: unknown }).file,
        null,
      );

      await assert.rejects(
        readBoard(
          client(bob),
          bob,
          new URLSearchParams({ board: board.boardId! }),
        ),
      );
      assert.equal(
        await mutateFinance(client(alice), alice, {
          action: "account.save",
          name: "Bank",
          kind: "bank",
          opening_minor: "10000",
        }),
        null,
      );
      const finance = await readFinance(
        client(alice),
        alice,
        new URLSearchParams(),
        "2026-10-01",
        1,
      );
      assert.equal((finance as { accounts: unknown[] }).accounts.length, 1);
      assert.deepEqual(finance.records, []);
      assert.equal(finance.total, 0);

      assert.equal(
        (await mutateToolUsage(client(alice), "add-favorite", "jwt-parser"))
          .error,
        null,
      );
      assert.equal((await readFavorites(client(alice))).data?.length, 1);
      assert.equal((await readFavorites(client(bob))).data?.length, 0);
      await Promise.all([
        mutateToolUsage(client(alice), "record-history", "jwt-parser"),
        mutateToolUsage(client(alice), "record-history", "jwt-parser"),
      ]);
      const [history] = await runtime.run(identity(alice), (tx) =>
        tx.execute(
          sql`select visit_count from studio.tool_history where user_id=${alice} and tool_id='jwt-parser'`,
        ),
      );
      assert.equal(history?.visit_count, 2);
      const typing = await saveTypingResult(client(alice), {
        wpm: 75,
        accuracy: "99.25",
        duration_seconds: 60,
        total_characters: 300,
        correct_characters: 298,
        text_length: 300,
      });
      assert.equal(typing.error, null);
      assert.equal(typing.data?.accuracy, 99.25);
      assert.equal((await readTypingResults(client(alice), 0, 20)).count, 1);
      assert.equal((await readTypingResults(client(bob), 0, 20)).count, 0);
      process.env.APP_DATABASE_URL = applicationUrl(url, "auth");
      assert.equal(
        (
          await updateOwnProfile(client(alice), {
            first_name: "Alice",
            last_name: "Test",
          })
        ).error,
        null,
      );
      assert.equal((await readOwnProfile(client(alice)))?.first_name, "Alice");
      assert.notEqual((await readOwnProfile(client(bob)))?.first_name, "Alice");
      await operator.db
        .update(iamProfiles)
        .set({ status: "suspended" })
        .where(eq(iamProfiles.user_id, bob));
      assert.deepEqual(
        await runtime.run(identity(bob), (tx) =>
          readPreferences(tx, bob, "files"),
        ),
        {},
      );
      await assert.rejects(
        runtime.run(identity(bob), (tx) =>
          tx.insert(studioWorkspacePreferences).values({
            user_id: bob,
            surface: "files",
            preferences: { view: "grid" },
          }),
        ),
      );
      process.env.APP_DATABASE_URL = applicationUrl(url, "admin");
      const draft = await contentOperation(
        client(alice),
        "blog_posts",
        "create",
        null,
        {
          title: "Local draft",
          slug: "local-draft",
          content: "Private draft",
          is_visible: true,
          is_published: false,
        },
      );
      assert.equal(draft.error, null);
      const draftId = (draft.data as { id: string }).id;
      assert.equal(
        (
          await contentOperation(client(bob), "blog_posts", "update", draftId, {
            title: "Denied",
          })
        ).data,
        null,
      );
      assert.equal(
        (await readWorkspace(client(alice), ["hero", "blog_posts"], ["hero"]))
          .hero?.length,
        1,
      );
      assert.equal(
        (await readSkillCategories(client(alice)))[0]?.skills[0]?.name,
        "PostgreSQL",
      );
      const published = await contentOperation(
        client(alice),
        "blog_posts",
        "create",
        null,
        {
          title: "Published",
          slug: "published",
          content: "Public content",
          is_published: true,
          is_visible: true,
          published_at: "2026-10-01T00:00:00Z",
        },
      );
      assert.equal(published.error, null);
      process.env.APP_DATABASE_URL = applicationUrl(url, "portfolio");
      const posts = await readPublishedPosts();
      // Content migrations may seed other posts; assert the fixtures' visibility.
      assert.equal(posts.filter((post) => post.slug === "published").length, 1);
      assert.equal(
        posts.some((post) => post.slug === "local-draft"),
        false,
      );
      assert.equal(
        (await readPublishedPost("published"))?.content,
        "Public content",
      );
      assert.equal(await readPublishedPost("local-draft"), null);
      const publicData = await readPublicPortfolio();
      assert.ok(publicData.heroResult.data);
      assert.equal((publicData.skillsResult.data as unknown[]).length, 1);
      if (process.argv.includes("--benchmark"))
        await benchmarkWorkflows(client(alice));
      // Live IAM revocation applies despite the same still-valid signed subject.
      execute(
        `delete from iam.product_role_assignments where user_id='${alice}' and product_key='portfolio';`,
      );
      assert.equal(
        (
          await contentOperation(
            client(alice),
            "blog_posts",
            "update",
            draftId,
            { title: "Revoked" },
          )
        ).data,
        null,
      );
      await assert.rejects(
        deniedAdmin.run(identity(bob), (tx) =>
          tx
            .insert(studioWorkspacePreferences)
            .values({ user_id: alice, surface: "files", preferences: {} }),
        ),
      );
      console.log(
        "Real Admin, Portfolio, Auth and Studio repositories passed: restricted logins, CRUD, relations, publication filtering, ownership, live IAM revocation, denied users, rollback and pooled identity reset.",
      );
    } finally {
      await closeApplicationDatabases();
      await Promise.all([
        operator.close(),
        runtime.close(),
        rawRuntime.close(),
        deniedAdmin.close(),
      ]);
    }
  });
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
