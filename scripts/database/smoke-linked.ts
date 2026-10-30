import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { sql } from "drizzle-orm";
import {
  createDatabase,
  type RuntimeProduct,
} from "@jayantgoyal/database/node";
import { readPublicPortfolio } from "../../apps/portfolio/web/src/lib/portfolio/database";
import { readPublishedPosts } from "../../apps/portfolio/web/src/lib/blog/database";
import { closeApplicationDatabases } from "../../packages/web/auth/src/database";
import { projectRef } from "./linked";

/** Hosted read-only checks: no private records, synthetic users or test writes. */
async function main() {
  for (const product of [
    "portfolio",
    "studio",
    "admin",
    "auth",
  ] as RuntimeProduct[]) {
    const env = parseEnv(
      readFileSync(`apps/${product}/web/.env.local`, "utf8"),
    );
    const connectionString = env.APP_DATABASE_URL;
    if (
      !connectionString ||
      !new URL(connectionString).username.endsWith(`.${projectRef}`)
    )
      throw new Error("Wrong application database target.");
    const connection = createDatabase({
      connectionString,
      caCertificate: env.APP_DATABASE_CA_PEM,
    });
    try {
      const [role] = await connection.db.execute(
        sql`select current_user as role,rolsuper,rolbypassrls from pg_roles where rolname=current_user`,
      );
      assert.equal(role?.role, `jg_${product}`);
      assert.equal(role?.rolsuper, false);
      assert.equal(role?.rolbypassrls, false);
      await assert.rejects(connection.db.execute(sql`set role service_role`));
      console.log(
        `${product}: restricted hosted login and service-role denial passed.`,
      );
    } finally {
      await connection.close();
    }
    if (product === "portfolio") {
      process.env.APP_DATABASE_URL = connectionString;
      if (env.APP_DATABASE_CA_PEM)
        process.env.APP_DATABASE_CA_PEM = env.APP_DATABASE_CA_PEM;
      const data = await readPublicPortfolio();
      assert.ok(data.heroResult.data);
      assert.ok(data.aboutResult.data);
      assert.ok(data.contactResult.data);
      const posts = await readPublishedPosts();
      assert.ok(
        posts.every(
          (post) =>
            !Object.hasOwn(post, "is_published") &&
            !Object.hasOwn(post, "is_visible"),
        ),
      );
      console.log(
        "Portfolio: real hosted public content and explicit Blog output contract passed under anon RLS.",
      );
    }
  }
}
void main()
  .catch((error) => {
    const cause =
      error && typeof error === "object" && "cause" in error
        ? error.cause
        : error;
    const code =
      cause && typeof cause === "object" && "code" in cause
        ? String(cause.code)
        : "unknown";
    console.error(
      `Hosted read-only smoke failed (${code}). Connection details were not logged.`,
    );
    process.exitCode = 1;
  })
  .finally(closeApplicationDatabases);
