import assert from "node:assert/strict";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";
import { sql } from "drizzle-orm";
import { createDatabase } from "@jayantgoyal/database/node";
import { withLocalPostgres } from "./local-postgres";
import { currentSchema, orderStatements } from "./schema-state";

const structure = sql`
 select 'policy' as kind,schemaname as schema,tablename as table,policyname as name,permissive||'|'||roles::text||'|'||cmd||'|'||coalesce(qual,'')||'|'||coalesce(with_check,'') as definition
 from pg_policies where schemaname in ('iam','studio','portfolio')
 union all
 select 'rls',n.nspname,t.relname,t.relname,t.relrowsecurity::text||'|'||t.relforcerowsecurity::text
 from pg_class t join pg_namespace n on n.oid=t.relnamespace where n.nspname in ('iam','studio','portfolio') and t.relkind='r'
 union all
 select 'constraint' as kind,n.nspname as schema,t.relname as table,c.conname as name,pg_get_constraintdef(c.oid) as definition
 from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace
 where n.nspname in ('iam','studio','portfolio') and (c.contype<>'f' or c.confrelid::regclass::text not like 'auth.%')
 union all
 select 'index',n.nspname,t.relname,i.relname,pg_get_indexdef(i.oid)
 from pg_index x join pg_class i on i.oid=x.indexrelid join pg_class t on t.oid=x.indrelid join pg_namespace n on n.oid=t.relnamespace
 where n.nspname in ('iam','studio','portfolio')
 union all
 select 'column',n.nspname,t.relname,a.attname,format_type(a.atttypid,a.atttypmod)||'|'||a.attnotnull||'|'||coalesce(pg_get_expr(d.adbin,d.adrelid),'')
 from pg_attribute a join pg_class t on t.oid=a.attrelid join pg_namespace n on n.oid=t.relnamespace left join pg_attrdef d on d.adrelid=t.oid and d.adnum=a.attnum
 where n.nspname in ('iam','studio','portfolio') and t.relkind='r' and a.attnum>0 and not a.attisdropped
 union all
 select 'view',n.nspname,c.relname,c.relname,pg_get_viewdef(c.oid)||'|'||coalesce(c.reloptions::text,'')
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname in ('iam','studio','portfolio') and c.relkind='v'
 order by kind,schema,"table",name`;

/** Rebuilds table DDL only in a disposable database and compares PG's own catalog. */
async function main() {
  await withLocalPostgres(async (url) => {
    const c = createDatabase({ connectionString: url });
    try {
      const before = [...(await c.db.execute(structure))];
      const current = currentSchema();
      const ddl = orderStatements(
        await generateMigration(generateDrizzleJson({}), current),
      );
      // An auth-backed lookup view survives dropping application tables.
      await c.db.execute(sql`drop view iam.admin_targets`);
      const tables = await c.db.execute(
        sql`select tablename,schemaname from pg_tables where schemaname in ('iam','studio','portfolio')`,
      );
      for (const t of tables)
        await c.db.execute(
          sql.raw(`drop table "${t.schemaname}"."${t.tablename}" cascade`),
        );
      for (const statement of ddl) {
        if (/^CREATE (SCHEMA|TYPE)/.test(statement)) continue;
        await c.db.execute(sql.raw(statement));
      }
      const after = [...(await c.db.execute(structure))];
      assert.deepEqual(
        after,
        before,
        "Maintained tables must reproduce existing columns, constraints and indexes.",
      );
      // A representative additive change uses the same API as db:generate.
      const next = structuredClone(current);
      next.tables["studio.workspace_preferences"]!.columns.orm_probe = {
        name: "orm_probe",
        type: "text",
        primaryKey: false,
        notNull: false,
      };
      const delta = await generateMigration(current, next);
      assert.equal(delta.length, 1);
      assert.match(delta[0]!, /ADD COLUMN "orm_probe" text/);
      await c.db.transaction(async (tx) => {
        await tx.execute(sql.raw(delta[0]!));
        await tx.execute(
          sql`insert into studio.workspace_preferences(user_id,surface,preferences,orm_probe) values ('00000000-0000-4000-8000-000000000001','files','{}','migration works')`,
        );
        assert.equal(
          (
            await tx.execute(
              sql`select orm_probe from studio.workspace_preferences`,
            )
          )[0]?.orm_probe,
          "migration works",
        );
      });
      console.log(
        `Schema round-trip passed for ${before.length} catalog objects; generated additive migration applied and queried locally.`,
      );
    } finally {
      await c.close();
    }
  });
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
