import "server-only";
import { sql } from "drizzle-orm";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  databaseError,
  requireCapability,
  type DatabaseTransaction,
} from "@jayantgoyal/database";
import { runData } from "@jayantgoyal/web-auth/data";
import type {
  AccessCatalog,
  AccessChange,
  AccessRole,
  AccessRule,
} from "./access-control";

/** Read the live IAM catalog and latest audit events without per-row API requests. */
export function readAccessCatalog(client: SupabaseClient) {
  return runData(
    client,
    async (tx) => {
      await requireCapability(tx, "admin.access.read");
      const roles = await tx.execute<AccessRole & Record<string, unknown>>(sql`
      select r.key,r.name,r.description,r.product_key,r.is_system,r.updated_at::text as revision,
        coalesce((select array_agg(c.capability_key order by c.capability_key) from iam.role_capabilities c where c.role_key=r.key),array[]::text[]) as capabilities,
        (select count(*)::int from iam.product_role_assignments a where a.role_key=r.key) as assigned_count
      from iam.roles r where r.scope_type='product' and r.product_key in ('admin','studio') order by r.product_key,r.is_system desc,r.name`);
      const capabilities = await tx.execute<
        AccessCatalog["capabilities"][number] & Record<string, unknown>
      >(
        sql`select key,product_key,resource,action,description from iam.capabilities order by product_key,resource,action`,
      );
      const rules = await tx.execute<AccessRule & Record<string, unknown>>(
        sql`select id,name,capability_key,condition,start_hour,end_hour,enabled,updated_at::text as revision from iam.access_rules order by created_at desc`,
      );
      const audit = await tx.execute<
        AccessCatalog["audit"][number] & Record<string, unknown>
      >(
        sql`select id,action,subject_type,subject_key,actor_user_id,occurred_at from iam.access_audit_events order by occurred_at desc,id desc limit 50`,
      );
      return {
        roles: [...roles],
        capabilities: [...capabilities],
        rules: [...rules],
        audit: [...audit],
      } satisfies AccessCatalog;
    },
    true,
  );
}

async function roleChange(
  tx: DatabaseTransaction,
  actor: string,
  input:
    | Extract<AccessChange, { kind: "role" }>
    | Extract<AccessChange, { action: "delete" }>,
) {
  const [current] = await tx.execute(
    sql`select key,is_system,updated_at::text as revision from iam.roles where key=${input.key}`,
  );
  if ((current?.revision ?? null) !== input.revision) databaseError("40001");
  if (current?.is_system) databaseError("42501");
  const [assigned] = await tx.execute(
    sql`select exists(select 1 from iam.product_role_assignments where role_key=${input.key} and user_id=${actor}::uuid) as self, exists(select 1 from iam.product_role_assignments where role_key=${input.key}) as any`,
  );
  if (assigned?.self) databaseError("42501");
  if (input.action === "delete") {
    if (!current) databaseError("P0002");
    if (assigned?.any) databaseError("23503");
    await tx.execute(
      sql`delete from iam.roles where key=${input.key} and not is_system`,
    );
    return;
  }
  if (input.kind !== "role") databaseError("22023");
  const valid = await tx.execute(
    sql`select key from iam.capabilities where key in (select jsonb_array_elements_text(${JSON.stringify(input.capabilities)}::jsonb)) and key not like 'admin.access.%' and (product_key=${input.product} or (${input.product}='admin' and product_key='portfolio'))`,
  );
  if (valid.length !== input.capabilities.length) databaseError("22023");
  await tx.execute(sql`insert into iam.roles(key,name,description,scope_type,product_key,is_system) values(${input.key},${input.name},${input.description},'product',${input.product},false)
    on conflict(key) do update set name=excluded.name,description=excluded.description,updated_at=clock_timestamp()`);
  await tx.execute(
    sql`delete from iam.role_capabilities where role_key=${input.key}`,
  );
  for (const capability of input.capabilities)
    await tx.execute(
      sql`insert into iam.role_capabilities(role_key,capability_key) values(${input.key},${capability})`,
    );
}

async function ruleChange(
  tx: DatabaseTransaction,
  input: Exclude<AccessChange, { kind: "role"; action: "save" }>,
) {
  const id = input.action === "delete" ? input.key : input.id;
  const [current] = id
    ? await tx.execute(
        sql`select updated_at::text as revision from iam.access_rules where id=${id}::uuid`,
      )
    : [];
  if ((current?.revision ?? null) !== input.revision) databaseError("40001");
  if (input.action === "delete") {
    if (!current) databaseError("P0002");
    await tx.execute(sql`delete from iam.access_rules where id=${id}::uuid`);
    return id!;
  }
  const [capability] = await tx.execute(
    sql`select key from iam.capabilities where key=${input.capability}`,
  );
  if (!capability) databaseError("22023");
  const [row] =
    await tx.execute(sql`insert into iam.access_rules(id,name,capability_key,condition,start_hour,end_hour,enabled)
    values(coalesce(${id}::uuid,gen_random_uuid()),${input.name},${input.capability},${input.condition},${input.start},${input.end},${input.enabled})
    on conflict(id) do update set name=excluded.name,capability_key=excluded.capability_key,condition=excluded.condition,start_hour=excluded.start_hour,end_hour=excluded.end_hour,enabled=excluded.enabled,updated_at=clock_timestamp() returning id`);
  return String(row!.id);
}

/** Serialize catalog edits with assignments; commit permissions and audit atomically. */
export function changeAccessControl(
  client: SupabaseClient,
  input: AccessChange,
) {
  return runData(
    client,
    async (tx, actor) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended('iam-access-control',0))`,
      );
      await requireCapability(tx, "admin.access.manage");
      let key: string;
      if (input.kind === "role") {
        await roleChange(tx, actor, input);
        key = input.key;
      } else key = await ruleChange(tx, input);
      await tx.execute(sql`insert into iam.access_audit_events(actor_user_id,action,subject_type,subject_key,source,metadata)
      values(${actor}::uuid,${input.action === "delete" ? "access_control_deleted" : "access_control_saved"},${input.kind === "role" ? "role" : "access_rule"},${key},'admin_web',${JSON.stringify(input)}::jsonb)`);
      return { key };
    },
    true,
  );
}
