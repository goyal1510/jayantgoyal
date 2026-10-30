import { sql, is } from "drizzle-orm";
import { PgDialect, PgTable, getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "@jayantgoyal/database/schema";

/** Metadata only: never reads application row values or Supabase-managed tables. */
export const catalogQuery = sql`
  select table_schema, table_name, column_name, is_nullable, data_type
  from information_schema.columns c
  where exists (select 1 from information_schema.tables t where t.table_schema=c.table_schema and t.table_name=c.table_name and t.table_type='BASE TABLE')
    and table_schema in ('iam', 'studio', 'portfolio')
  order by table_schema, table_name, ordinal_position
`;

export const catalogSql = new PgDialect().sqlToQuery(catalogQuery).sql;

export interface CatalogColumn extends Record<string, unknown> {
  table_schema: string;
  table_name: string;
  column_name: string;
  is_nullable: string;
  data_type: string;
}

/** Checks column presence, nullability and SQL data types against the query maps. */
export function checkCatalog(rows: CatalogColumn[]) {
  const remaining = new Map(
    rows.map((row) => [
      `${row.table_schema}.${row.table_name}.${row.column_name}`,
      row,
    ]),
  );
  let count = 0;
  let tableCount = 0;
  for (const table of Object.values(schema)) {
    if (!is(table, PgTable)) continue;
    tableCount++;
    const config = getTableConfig(table);
    for (const column of config.columns) {
      const key = `${config.schema}.${config.name}.${column.name}`;
      const row = remaining.get(key);
      if (!row)
        throw new Error(`Database query mapping is missing or differs: ${key}`);
      const type = column.getSQLType();
      const expected = type.endsWith("[]")
        ? "ARRAY"
        : type === "date"
          ? "date"
          : type.startsWith("numeric")
            ? "numeric"
            : type.startsWith("timestamp")
              ? "timestamp with time zone"
              : type.startsWith("time")
                ? "time without time zone"
                : type.startsWith('"') || column.columnType === "PgEnumColumn"
                  ? "USER-DEFINED"
                  : type;
      if (
        (row.is_nullable === "NO") !== column.notNull ||
        row.data_type !== expected
      ) {
        throw new Error(`Database column type/nullability differs: ${key}`);
      }
      remaining.delete(key);
      count++;
    }
  }
  if (remaining.size)
    throw new Error(
      `${remaining.size} database columns are not mapped; regenerate the query schema.`,
    );
  console.log(`ORM mappings match ${tableCount} tables and ${count} columns.`);
}
