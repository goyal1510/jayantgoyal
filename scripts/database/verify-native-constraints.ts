import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { createDatabase } from "@jayantgoyal/database/node";
import {
  caseStudyShape,
  publishedCaseStudy,
  exactTextObjectArray,
  nonblankTextArray,
  uuidV7Default,
} from "../../packages/integrations/database/src/schema/expressions";
import { withLocalPostgres } from "./local-postgres";

/** Compare native constraints against the retained SQL implementations before retirement. */
async function main() {
  await withLocalPostgres(
    async (url) => {
      const connection = createDatabase({ connectionString: url });
      try {
        const objects: unknown[] = [
          null,
          [],
          {},
          "x",
          1,
          true,
          [null],
          [1],
          [[]],
          [{ label: "a", value: "b" }],
          [{ label: " ", value: "b" }],
          [{ label: "a" }],
          [{ label: null, value: "b" }],
          [{ label: ["a"], value: "b" }],
          [{ label: "a", value: "b", extra: 1 }],
          [{ label: "\t", value: "\n" }],
        ];
        for (const value of objects) {
          const [row] = await connection.db.execute(
            sql`select portfolio.is_exact_text_object_array(v,array['label','value']) as old, ${exactTextObjectArray("v", ["label", "value"])} as next from (select ${JSON.stringify(value)}::jsonb as v) q`,
          );
          assert.equal(
            row?.next,
            row?.old,
            `Exact object array: ${JSON.stringify(value)}`,
          );
        }
        const complete = Object.fromEntries(
          [
            "problem",
            "solution",
            "architecture",
            "security",
            "tradeoffs",
            "outcome",
            "next_improvement",
          ].map((key) => [key, "text"]),
        );
        const cases: unknown[] = [
          null,
          {},
          { ...complete, decisions: [] },
          { ...complete, decisions: [{}, {}] },
          {
            ...complete,
            decisions: [
              { title: "a", detail: "b" },
              { title: "c", detail: "d" },
            ],
          },
          { ...complete, decisions: [{ title: ["a"], detail: "b" }] },
          { ...complete, decisions: [null] },
          { ...complete, decisions: [[{ title: "a", detail: "b" }]] },
          { ...complete, problem: " ", decisions: [] },
        ];
        for (const value of cases) {
          const [row] = await connection.db.execute(
            sql`select (v is null or portfolio.is_work_case_study_shape(v)) as old_shape, ${caseStudyShape("v")} as next_shape, portfolio.is_complete_work_case_study(v) as old_complete, ${publishedCaseStudy("v", "true")} as next_complete from (select ${JSON.stringify(value)}::jsonb as v) q`,
          );
          assert.equal(
            row?.next_shape,
            row?.old_shape,
            `Case shape: ${JSON.stringify(value)}`,
          );
          assert.equal(
            row?.next_complete,
            row?.old_complete,
            `Published case: ${JSON.stringify(value)}`,
          );
        }
        for (const value of [
          [],
          ["x"],
          [""],
          [" "],
          ["\t"],
          [null],
          ["x", null],
        ]) {
          const [row] = await connection.db.execute(
            sql`select foundation.is_nonblank_text_array(v) as old, ${nonblankTextArray("v")} as next from (select array(select jsonb_array_elements_text(${JSON.stringify(value)}::jsonb)) as v) q`,
          );
          assert.equal(
            row?.next,
            row?.old,
            `Text array: ${JSON.stringify(value)}`,
          );
        }
        const [uuid] = await connection.db.execute(
          sql`select ${uuidV7Default}::text as id`,
        );
        assert.match(
          String(uuid?.id),
          /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
        console.log("Native constraint equivalence and UUIDv7 checks passed.");
      } finally {
        await connection.close();
      }
    },
    { transition: false },
  );
}
void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
