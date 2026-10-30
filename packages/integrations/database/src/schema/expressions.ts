import { sql } from "drizzle-orm";

/** UUIDv7 defaults expressed with PostgreSQL built-ins, without a stored helper. */
export const uuidV7Default = sql.raw(
  `((lpad(to_hex((extract(epoch from clock_timestamp()) * 1000)::bigint),12,'0') || '7' || substr(replace(gen_random_uuid()::text,'-',''),14,3) || substr(replace(gen_random_uuid()::text,'-',''),17,16))::uuid)`,
);

/** Arguments below are schema-owned identifiers, never request values. */
export function nonblankTextArray(column: string) {
  return sql.raw(
    `not jsonb_path_exists(to_jsonb(${column}), '$[*] ? (@ == null || @ like_regex "^ *$")')`,
  );
}

export function exactTextObjectArray(column: string, keys: readonly string[]) {
  const missing = keys
    .map(
      (key) =>
        `!exists(@.${key}) || @.${key}.type() != "string" || @.${key} like_regex "^ *$"`,
    )
    .join(" || ");
  const extra = keys.map((key) => `@.key != "${key}"`).join(" && ");
  return sql.raw(`case when ${column} is null then null when jsonb_typeof(${column}) <> 'array' then false else
    not jsonb_path_exists(${column}, 'strict $[*] ? (@.type() != "object")')
    and not jsonb_path_exists(${column}, '$[*] ? (${missing})')
    and not jsonb_path_exists(${column}, '$[*].keyvalue() ? (${extra})', '{}'::jsonb, true) end`);
}

const caseFields = [
  "problem",
  "solution",
  "architecture",
  "security",
  "tradeoffs",
  "outcome",
  "next_improvement",
];
function caseShape(column: string) {
  return `${column} is not null and jsonb_typeof(${column})='object' and ${caseFields.map((key) => `jsonb_typeof(${column}->'${key}')='string'`).join(" and ")}
    and jsonb_typeof(${column}->'decisions')='array'
    and not jsonb_path_exists(${column}->'decisions', 'strict $[*] ? (@.type() != "object")')
    and not jsonb_path_exists(${column}->'decisions', '$[*] ? (@.title.type() != "string" || @.detail.type() != "string")')`;
}

export function caseStudyShape(column: string) {
  return sql.raw(`(${column} is null or (${caseShape(column)}))`);
}

export function publishedCaseStudy(column: string, published: string) {
  return sql.raw(`(not ${published} or (case when not (${caseShape(column)}) then false else
    ${caseFields.map((key) => `btrim(${column}->>'${key}')<>''`).join(" and ")}
    and jsonb_array_length(${column}->'decisions')>=2
    and not jsonb_path_exists(${column}->'decisions', '$[*] ? (@.title like_regex "^ *$" || @.detail like_regex "^ *$")') end))`);
}
