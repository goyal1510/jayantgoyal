import { sql } from "drizzle-orm";
import { databaseError, type DatabaseTransaction } from "@jayantgoyal/database";

/** Serialize currency changes with account creation, preserving the original lock key. */
export async function validateCurrency(
  tx: DatabaseTransaction,
  user: string,
  currency: unknown,
) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${user},2))`,
  );
  const [row] =
    await tx.execute(sql`select exists(select 1 from studio.finance_settings
    where user_id=${user}::uuid and currency<>${currency}
      and exists(select 1 from studio.finance_accounts where user_id=${user}::uuid)) as invalid`);
  if (row?.invalid) databaseError("22023");
}

/** Validate the merged row inside its mutation transaction; never trust owner input. */
export async function validateFinanceWrite(
  tx: DatabaseTransaction,
  user: string,
  table: string,
  operation: "insert" | "update" | "delete",
  values: Record<string, unknown>,
  id?: string | null,
) {
  if (!table.startsWith("finance_") || operation === "delete") return;
  if (table === "finance_accounts") {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${user},2))`,
    );
    if (operation === "insert")
      await tx.execute(
        sql`insert into studio.finance_settings(user_id) values(${user}::uuid) on conflict(user_id) do nothing`,
      );
    return;
  }
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${user},1))`,
  );
  const [previous] =
    operation === "update"
      ? await tx.execute(
          sql`select * from studio.${sql.identifier(table)} where id=${id}::uuid and user_id=${user}::uuid for update`,
        )
      : [];
  if (operation === "update" && !previous) return;
  const row = { ...previous, ...values };
  if (table === "finance_categories") {
    if (row.parent_id) {
      const [parent] = await tx.execute(
        sql`select kind from studio.finance_categories where id=${row.parent_id}::uuid and user_id=${user}::uuid`,
      );
      if (!parent || parent.kind !== row.kind) databaseError("22023");
      const [cycle] = await tx.execute(sql`with recursive chain as (
        select id,parent_id from studio.finance_categories where id=${row.parent_id}::uuid and user_id=${user}::uuid
        union select c.id,c.parent_id from studio.finance_categories c join chain on c.id=chain.parent_id where c.user_id=${user}::uuid
      ) select exists(select 1 from chain where id=${id ?? values.id ?? null}::uuid) as invalid`);
      if (cycle?.invalid) databaseError("22023");
    }
    if (previous && row.kind !== previous.kind) {
      const [used] = await tx.execute(sql`select
        exists(select 1 from studio.finance_categories where parent_id=${id}::uuid)
        or exists(select 1 from studio.finance_transactions where category_id=${id}::uuid)
        or exists(select 1 from studio.finance_budgets where category_id=${id}::uuid) as invalid`);
      if (used?.invalid) databaseError("22023");
    }
    return;
  }
  if (row.category_id) {
    const [category] = await tx.execute(
      sql`select kind from studio.finance_categories where id=${row.category_id}::uuid and user_id=${user}::uuid`,
    );
    if (!category || category.kind !== row.kind) databaseError("22023");
    const [archived] = await tx.execute(sql`with recursive chain as (
      select id,parent_id,archived from studio.finance_categories where id=${row.category_id}::uuid and user_id=${user}::uuid
      union select c.id,c.parent_id,c.archived from studio.finance_categories c join chain on c.id=chain.parent_id where c.user_id=${user}::uuid
    ) select exists(select 1 from chain where archived) as invalid`);
    if (archived?.invalid) databaseError("22023");
  }
  if (table === "finance_transactions") {
    const [accounts] = await tx.execute(sql`select
      exists(select 1 from studio.finance_accounts where id=${row.account_id}::uuid and user_id=${user}::uuid and not archived)
      and (${row.destination_id ?? null}::uuid is null or exists(select 1 from studio.finance_accounts where id=${row.destination_id ?? null}::uuid and user_id=${user}::uuid and not archived)) as valid`);
    if (!accounts?.valid) databaseError("22023");
  }
}
