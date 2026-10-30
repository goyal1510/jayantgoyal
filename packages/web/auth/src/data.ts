import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  executeTable,
  executeRoutine,
  type ApplicationTable,
  type ApplicationRow,
  type TableOperation,
  type ApplicationRoutine,
  type DatabaseTransaction,
} from "@jayantgoyal/database";
import {
  withUserDatabase,
  withBackendDatabase,
  withPublicDatabase,
  configuredProduct,
} from "./database";

export interface DataError {
  code: string;
  message: string;
}
export type DataResult<T> =
  | { data: T; error: null }
  | { data: null; error: DataError };
function failure(error: unknown): DataError {
  const e = error as { code?: string };
  return {
    code: e?.code ?? "XX000",
    message: "Unable to complete database operation.",
  };
}

/** Execute product-owned business logic atomically under verified identity and RLS. */
export async function runData<T>(
  client: SupabaseClient,
  work: (tx: DatabaseTransaction, userId: string) => Promise<T>,
  backend = false,
): Promise<DataResult<T>> {
  try {
    const run = backend ? withBackendDatabase : withUserDatabase;
    return { data: await run(configuredProduct(), client, work), error: null };
  } catch (error) {
    return { data: null, error: failure(error) };
  }
}
type Rows<K extends ApplicationTable, O extends TableOperation> = O extends {
  one: "single";
}
  ? ApplicationRow<K>
  : O extends { one: "maybe" }
    ? ApplicationRow<K> | null
    : ApplicationRow<K>[];

async function query<K extends ApplicationTable, O extends TableOperation>(
  client: SupabaseClient,
  table: K,
  options: O,
  backend: boolean,
): Promise<DataResult<Rows<K, O>>> {
  try {
    const run = backend ? withBackendDatabase : withUserDatabase;
    const product = configuredProduct();
    return {
      data: (await run(product, client, (tx) =>
        executeTable(tx, table, options),
      )) as Rows<K, O>,
      error: null,
    };
  } catch (error) {
    return { data: null, error: failure(error) };
  }
}
/** Ordinary application queries always use authenticated RLS and verified JWT identity. */
export function queryData<K extends ApplicationTable, O extends TableOperation>(
  client: SupabaseClient,
  table: K,
  options: O,
) {
  return query(client, table, options, false);
}
/** Trusted server operations use only the owning login's explicitly granted tables/policies. */
export function backendQueryData<
  K extends ApplicationTable,
  O extends TableOperation,
>(client: SupabaseClient, table: K, options: O) {
  return query(client, table, options, true);
}

/** Calls a reviewed atomic SQL routine via Drizzle, never the HTTP Data API. */
export async function callData<T = unknown>(
  client: SupabaseClient | null,
  name: ApplicationRoutine,
  args: object = {},
  backend = false,
): Promise<DataResult<T>> {
  try {
    const work = (
      tx: Parameters<Parameters<typeof withPublicDatabase>[0]>[0],
      userId?: string,
    ) => {
      const supplied = args as Record<string, unknown>;
      for (const key of ["p_actor_user_id", "p_user_id"])
        if (Object.hasOwn(supplied, key) && supplied[key] !== userId)
          throw new Error("Routine actor differs from verified identity.");
      return executeRoutine(tx, name, supplied);
    };
    const data = await (backend ? withBackendDatabase : withUserDatabase)(
      configuredProduct(),
      client!,
      work,
    );
    return { data: data as T, error: null };
  } catch (error) {
    return { data: null, error: failure(error) };
  }
}
