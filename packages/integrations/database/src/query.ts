import { getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";

/** Explicit server-owned selection contracts; unknown/nested expressions fail closed. */
export function selectedColumns<T extends PgTable>(
  table: T,
  selection: string,
) {
  const all = getTableColumns(table);
  const selected: Record<string, PgColumn> = {};
  for (const field of selection.split(",").map((s) => s.trim())) {
    if (!Object.hasOwn(all, field))
      throw new Error("Unknown database selection column.");
    selected[field] = all[field]!;
  }
  return selected;
}

/** Packs independent bounded reads into one SQL statement without bypassing RLS. */
export function jsonRows<T>(query: SQL | { getSQL(): SQL }) {
  return sql<
    T[]
  >`(select coalesce(jsonb_agg(to_jsonb(rows)), '[]'::jsonb) from (${query}) rows)`;
}

/** JSON inside SQL must explicitly preserve nested field names and projections. */
export function jsonObject<T extends PgTable>(table: T, selection: string) {
  const fields = selectedColumns(table, selection);
  return sql`jsonb_build_object(${sql.join(
    Object.entries(fields).flatMap(([key, column]) => [
      sql`${key}::text`,
      sql`${column}`,
    ]),
    sql`, `,
  )})`;
}
