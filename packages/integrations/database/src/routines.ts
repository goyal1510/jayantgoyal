import { sql } from "drizzle-orm";
import type { DatabaseTransaction } from "./rls";

/** Only security predicates remain SQL routines; business operations live in product transactions. */
const applicationRoutines = {
  "iam.has_capability": {
    args: {
      p_capability_key: '"text"',
    },
    rows: false,
  },
  "iam.has_product_access": {
    args: {
      p_product_key: '"text"',
    },
    rows: false,
  },
  "iam.list_my_capabilities": {
    args: {},
    rows: true,
  },
} as const;
export type ApplicationRoutine = keyof typeof applicationRoutines;

export async function executeRoutine(
  tx: DatabaseTransaction,
  name: ApplicationRoutine,
  args: Record<string, unknown>,
) {
  if (!Object.hasOwn(applicationRoutines, name))
    throw new Error("Unknown application routine.");
  const definition = applicationRoutines[name];
  const parameters = Object.entries(args).map(([key, value]) => {
    if (!Object.hasOwn(definition.args, key))
      throw new Error("Unknown routine argument.");
    const cast = (definition.args as Record<string, string>)[key]!;
    const parameter =
      cast.includes("jsonb") && value !== null ? JSON.stringify(value) : value;
    return sql`${sql.identifier(key)} => ${sql.param(parameter)}::${sql.raw(cast)}`;
  });
  const [schema, fn] = name.split(".");
  const call = sql`${sql.identifier(schema!)}.${sql.identifier(fn!)}(${sql.join(parameters, sql`, `)})`;
  const result = definition.rows
    ? await tx.execute(
        sql`select coalesce(jsonb_agg(to_jsonb(result)), '[]'::jsonb) as value from ${call} result`,
      )
    : await tx.execute(sql`select to_jsonb(${call}) as value`);
  return result[0]?.value ?? null;
}
