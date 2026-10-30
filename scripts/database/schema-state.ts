import {
  generateDrizzleJson,
  generateMigration,
  type DrizzleSnapshotJSON,
} from "drizzle-kit/api";
import { readFileSync, readdirSync } from "node:fs";
import * as schema from "../../packages/integrations/database/src/schema";

export const checkpointDirectory = "drizzle/meta";

/** The checkpoint is a generation baseline, never an application ledger or DDL. */
function latestCheckpoint() {
  const file = readdirSync(checkpointDirectory)
    .filter((n) => n.endsWith("_snapshot.json"))
    .sort()
    .at(-1);
  if (!file) throw new Error("Missing reviewed Drizzle baseline.");
  return JSON.parse(
    readFileSync(`${checkpointDirectory}/${file}`, "utf8"),
  ) as DrizzleSnapshotJSON;
}

export function currentSchema(previous = latestCheckpoint()) {
  return generateDrizzleJson(schema, previous.id, [
    "iam",
    "studio",
    "portfolio",
  ]);
}

/** Drizzle generates SQL offline; the Drizzle migration workflow applies it. */
export function orderStatements(statements: string[]) {
  // Views must follow tables but precede policies that read them. Order view dependencies.
  const views = statements.filter((s) => s.startsWith("CREATE VIEW"));
  const orderedViews: string[] = [];
  while (views.length) {
    const index = views.findIndex(
      (candidate) =>
        !views.some(
          (other) =>
            other !== candidate &&
            (() => {
              const match = /^CREATE VIEW "([^"]+)"\."([^"]+)"/.exec(other);
              return (
                match &&
                (candidate.includes(`${match[1]}.${match[2]}`) ||
                  candidate.includes(`"${match[1]}"."${match[2]}"`))
              );
            })(),
        ),
    );
    if (index < 0) throw new Error("Circular view dependency.");
    orderedViews.push(views.splice(index, 1)[0]!);
  }
  return [
    ...statements.filter(
      (s) =>
        !s.startsWith("CREATE VIEW") &&
        !s.includes(" POLICY ") &&
        !s.includes(" FOREIGN KEY "),
    ),
    ...orderedViews,
    ...statements.filter((s) => s.includes(" POLICY ")),
    ...statements.filter((s) => s.includes(" FOREIGN KEY ")),
  ];
}

export async function schemaChanges() {
  const previous = latestCheckpoint();
  const current = currentSchema(previous);
  return {
    current,
    statements: orderStatements(await generateMigration(previous, current)),
  };
}
