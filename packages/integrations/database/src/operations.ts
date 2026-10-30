import {
  and,
  asc,
  desc,
  eq,
  ne,
  isNull,
  like,
  sql,
  getTableColumns,
  type SQL,
} from "drizzle-orm";
import { type PgTable } from "drizzle-orm/pg-core";
import { applicationTables, type ApplicationTable } from "./tables";
import type { DatabaseTransaction } from "./rls";

export interface TableOperation {
  select?: string;
  operation?: "insert" | "update" | "delete" | "upsert";
  values?: Record<string, unknown> | Record<string, unknown>[];
  filters?: readonly (readonly [
    string,
    "eq" | "neq" | "is" | "like",
    unknown,
  ])[];
  order?: readonly (readonly [string, boolean])[];
  limit?: number;
  one?: "single" | "maybe";
  conflict?: string;
  ignoreDuplicates?: boolean;
}

/** Compile a bounded server-owned operation into parameterized Drizzle SQL.
 * Column names are checked against schema metadata; RLS is enforced by the caller's transaction.
 * JSON projection preserves PostgreSQL's existing HTTP JSON number/date representation.
 */
export async function executeTable(
  tx: DatabaseTransaction,
  name: ApplicationTable,
  options: TableOperation,
) {
  if (!Object.hasOwn(applicationTables, name))
    throw new Error("Unknown application table.");
  const table: PgTable = applicationTables[name];
  const columns = getTableColumns(table);
  const column = (key: string) => {
    if (!Object.hasOwn(columns, key))
      throw new Error("Unknown application column.");
    return columns[key]!;
  };
  const where = and(
    ...(options.filters ?? []).map(([key, op, value]): SQL => {
      const field = column(key);
      if (op === "is") {
        if (value === null) return isNull(field);
        if (typeof value === "boolean") return eq(field, value);
        throw new Error("Invalid IS filter.");
      }
      if (op === "eq") return eq(field, value);
      if (op === "neq") return ne(field, value);
      if (op === "like") return like(field, String(value));
      throw new Error("Unsupported filter.");
    }),
  );
  const fields =
    options.select && options.select !== "*"
      ? Object.fromEntries(
          options.select.split(",").map((key) => {
            key = key.trim();
            return [key, column(key)];
          }),
        )
      : columns;
  let rows: Record<string, unknown>[];
  if (!options.operation) {
    const query = tx
      .select(fields)
      .from(table)
      .where(where)
      .orderBy(
        ...(options.order ?? []).map(([key, ascending]) =>
          ascending ? asc(column(key)) : desc(column(key)),
        ),
      )
      .$dynamic();
    if (options.limit !== undefined) query.limit(options.limit);
    const result = await tx.execute<{ row: Record<string, unknown> }>(
      sql`select to_jsonb(result) as row from (${query}) result`,
    );
    rows = result.map((item) => item.row);
  } else {
    if (
      ["update", "delete"].includes(options.operation) &&
      !options.filters?.length
    )
      throw new Error("Mutation requires an explicit filter.");
    const values = options.values;
    if (values)
      for (const row of Array.isArray(values) ? values : [values])
        for (const key of Object.keys(row)) column(key);
    const returning = options.select !== undefined;
    if (options.operation === "delete") {
      const query = tx.delete(table).where(where);
      rows = returning ? await query.returning(fields) : (await query, []);
    } else if (options.operation === "update") {
      if (!values || Array.isArray(values))
        throw new Error("Expected one update object.");
      const query = tx.update(table).set(values).where(where);
      rows = returning ? await query.returning(fields) : (await query, []);
    } else {
      if (!values) throw new Error("Expected insert values.");
      const query = tx
        .insert(table)
        .values(Array.isArray(values) ? values : [values]);
      const insert =
        options.operation === "upsert" && options.ignoreDuplicates
          ? query.onConflictDoNothing({
              target: options.conflict
                ?.split(",")
                .map((key) => column(key.trim())),
            })
          : query;
      if (options.operation === "upsert" && !options.ignoreDuplicates)
        throw new Error("An explicit upsert update is required.");
      rows = returning ? await insert.returning(fields) : (await insert, []);
    }
  }
  rows = rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => {
        const normalized = typeof value === "bigint" ? Number(value) : value;
        if (
          columns[key]?.dataType === "bigint" &&
          normalized !== null &&
          !Number.isSafeInteger(normalized)
        )
          throw new Error("Integer exceeds the API JSON range.");
        return [key, normalized];
      }),
    ),
  );
  if (
    options.one &&
    (rows.length > 1 || (options.one === "single" && rows.length !== 1))
  )
    throw Object.assign(new Error("Expected a single record."), {
      code: "PGRST116",
    });
  return options.one ? (rows[0] ?? null) : rows;
}
