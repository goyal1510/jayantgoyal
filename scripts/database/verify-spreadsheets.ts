import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDatabase } from "@jayantgoyal/database/node";
import { sql } from "drizzle-orm";
import { withLocalPostgres } from "./local-postgres";
import { closeApplicationDatabases } from "../../packages/web/auth/src/database";
import { createDirectoryPath } from "../../apps/studio/web/src/lib/file-manager/db-directories";
import {
  commitSpreadsheet,
  readSpreadsheets,
} from "../../apps/studio/web/src/lib/spreadsheet/server/repository";

const alice = "00000000-0000-4000-8000-000000000001";
const bob = "00000000-0000-4000-8000-000000000002";
const fileId = "11111111-1111-4111-8111-111111111111";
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
  } as unknown as Parameters<typeof readSpreadsheets>[0];
}

/** Exercise the actual product repository and RLS against disposable local PostgreSQL only. */
async function main() {
  await withLocalPostgres(async (url, execute) => {
    execute(
      readFileSync("supabase/tests/studio-workspaces/fixture.sql", "utf8"),
    );
    execute("insert into iam.products(key,name) values ('auth','Auth')");
    execute(
      "insert into studio.file_type_categories(type_name,display_name,icon,allowed_mime_types,max_size_bytes,can_preview) values ('code','Code','code',array['application/json'],25000000,true)",
    );
    const appUrl = new URL(url);
    appUrl.username = "jg_studio";
    process.env.APP_DATABASE_URL = appUrl.href;
    const owner = createDatabase({ connectionString: url });
    const a = client(alice),
      b = client(bob);
    try {
      const parentId = await createDirectoryPath(a, alice, "/Spreadsheets/");
      const input = {
        id: fileId,
        name: "Budget",
        revision: null,
        storagePath: `${alice}/spreadsheets/first.json`,
        bytes: 100,
        parentId,
      };
      const created = await commitSpreadsheet(a, input);
      assert.equal(created.error, null, JSON.stringify(created.error));
      assert.ok(created.data);
      assert.equal(
        (await readSpreadsheets(b, fileId)).data?.length,
        0,
        "Private workbook is invisible to another owner",
      );
      assert.equal((await readSpreadsheets(a, fileId)).data?.[0]?.id, fileId);
      const attempts = await Promise.all(
        ["second", "third"].map((revision) =>
          commitSpreadsheet(a, {
            ...input,
            revision: created.data!.revision,
            storagePath: `${alice}/spreadsheets/${revision}.json`,
          }),
        ),
      );
      assert.equal(
        attempts.filter((result) => !result.error).length,
        1,
        "Exactly one concurrent revision commits",
      );
      assert.equal(
        attempts.find((result) => result.error)?.error?.code,
        "40001",
      );
      const current = (await readSpreadsheets(a, fileId)).data![0]!;
      assert.equal(
        (
          await commitSpreadsheet(b, {
            ...input,
            revision: current.revision,
            storagePath: `${bob}/spreadsheets/attack.json`,
          })
        ).error?.code,
        "40001",
      );
      assert.equal(
        (
          await commitSpreadsheet(b, {
            ...input,
            id: "44444444-4444-4444-8444-444444444444",
          })
        ).error?.code,
        "42501",
        "Cannot bind a foreign owner's storage path",
      );
      await owner.db.execute(
        sql`insert into iam.user_permission_overrides(user_id,capability_key,effect) values(${alice}::uuid,'studio.files.update','deny')`,
      );
      assert.equal(
        (await commitSpreadsheet(a, { ...input, revision: current.revision }))
          .error?.code,
        "42501",
        "Individual Admin denial is enforced live",
      );
      await owner.db.execute(
        sql`delete from iam.user_permission_overrides where user_id=${alice}::uuid`,
      );
      await owner.db.execute(
        sql`update studio.file_entries set is_deleted=true,deleted_at=now() where id=${fileId}::uuid`,
      );
      assert.equal(
        (await readSpreadsheets(a, fileId)).data?.length,
        0,
        "Trashed files disappear from spreadsheets",
      );
      assert.equal(
        (await commitSpreadsheet(a, { ...input, revision: current.revision }))
          .error?.code,
        "40001",
        "Cannot overwrite a trashed workbook",
      );
      console.log(
        "Spreadsheet database checks passed: create/read, private ownership, optimistic concurrency, storage binding, individual permission denial, and trash.",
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
