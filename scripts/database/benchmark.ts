import { readExperienceTotal } from "../../apps/portfolio/web/src/lib/portfolio/experience-data";
import { readBoard } from "../../apps/studio/web/src/lib/scratchpad/read";
import { readFinance } from "../../apps/studio/web/src/lib/finance/read";
import { readPreferences } from "../../apps/studio/web/src/lib/workspaces/preferences-data";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { asc, eq, sql } from "drizzle-orm";
import { selectedColumns, executeTable } from "@jayantgoyal/database/node";
import * as schema from "@jayantgoyal/database/schema";
import {
  withPublicDatabase,
  withUserDatabase,
} from "../../packages/web/auth/src/database";
import { readPublicPortfolio } from "../../apps/portfolio/web/src/lib/portfolio/database";
import {
  readWorkspace,
  readOverview,
} from "../../apps/admin/web/src/lib/content-data";
import { readOwnProfile } from "../../packages/web/auth/src/profile-data";
import {
  PORTFOLIO_SELECT_COLUMNS,
  PORTFOLIO_ADMIN_SELECT_COLUMNS,
  PORTFOLIO_BLOG_CMS_SELECT_COLUMNS,
} from "@jayantgoyal/portfolio-contracts";

type Client = Parameters<typeof readOwnProfile>[0];
async function samples(run: () => Promise<unknown>) {
  for (let i = 0; i < 5; i++) await run();
  const values: number[] = [];
  for (let i = 0; i < 40; i++) {
    const start = performance.now();
    await run();
    values.push(performance.now() - start);
  }
  values.sort((a, b) => a - b);
  return {
    p50_ms: Number(values[20]!.toFixed(2)),
    p95_ms: Number(values[38]!.toFixed(2)),
  };
}

/** Local same-database SQL benchmark, excluding HTTP/Auth network and CDN caching. */
export async function benchmarkWorkflows(client: Client) {
  const publicTables = {
    hero: schema.portfolioHero,
    about: schema.portfolioAbout,
    contact: schema.portfolioContact,
    education: schema.portfolioEducation,
    experience: schema.portfolioExperience,
    skill_categories: schema.portfolioSkillCategories,
    skills: schema.portfolioSkills,
    work: schema.portfolioWork,
    certificates: schema.portfolioCertificates,
    nav_items: schema.portfolioNavItems,
    section_content: schema.portfolioSectionContent,
  };
  const publicBefore = () =>
    Promise.all([
      readExperienceTotal(),
      withPublicDatabase(async (tx) => {
        const tasks = Object.entries(publicTables).map(([key, table]) => {
          const columns = selectedColumns(
            table,
            PORTFOLIO_SELECT_COLUMNS[key as keyof typeof publicTables],
          );
          const visible =
            key !== "section_content" && "is_visible" in table
              ? eq(table.is_visible, true)
              : undefined;
          const order = "sort_order" in table ? [asc(table.sort_order)] : [];
          return tx
            .select(columns)
            .from(table)
            .where(visible)
            .orderBy(...order);
        });
        return Promise.all(tasks);
      }),
    ]);
  const homeBefore = () =>
    withUserDatabase("admin", client, async (tx) => {
      const reads: PromiseLike<unknown>[] = [
        tx
          .select(
            selectedColumns(
              schema.portfolioHero,
              PORTFOLIO_ADMIN_SELECT_COLUMNS.hero,
            ),
          )
          .from(schema.portfolioHero),
      ];
      for (const key of ["home", "hero", "resume", "engineering"]) {
        reads.push(
          tx
            .select(
              selectedColumns(
                schema.portfolioSectionContent,
                PORTFOLIO_ADMIN_SELECT_COLUMNS.section_content,
              ),
            )
            .from(schema.portfolioSectionContent)
            .where(eq(schema.portfolioSectionContent.section_key, key)),
        );
        reads.push(
          tx
            .select(
              selectedColumns(
                schema.portfolioNavItems,
                PORTFOLIO_ADMIN_SELECT_COLUMNS.nav_items,
              ),
            )
            .from(schema.portfolioNavItems)
            .where(eq(schema.portfolioNavItems.section_id, key)),
        );
      }
      return Promise.all(reads);
    });
  const overviewBefore = () =>
    Promise.all(
      (
        [
          "hero",
          "about",
          "skills",
          "experience",
          "work",
          "contact",
          "blog_posts",
          "section_content",
          "nav_items",
        ] as const
      ).map(async (name) => ({
        data: await withUserDatabase("admin", client, (tx) =>
          executeTable(tx, `portfolio.${name}`, {
            select:
              name === "blog_posts"
                ? PORTFOLIO_BLOG_CMS_SELECT_COLUMNS
                : PORTFOLIO_ADMIN_SELECT_COLUMNS[name],
            ...(["hero", "about", "contact"].includes(name)
              ? { one: "maybe" as const }
              : {}),
          }),
        ),
        error: null,
      })),
    );
  const overview = await readOverview(client);
  assert.deepEqual(
    overview,
    await overviewBefore(),
    "Batched overview must preserve all nine result envelopes.",
  );
  const overviewResult = {
    workflow: "Admin Portfolio overview",
    transactions_before: 9,
    transactions_after: 1,
    data_statements_before: 9,
    data_statements_after: 1,
    before: await samples(overviewBefore),
    after: await samples(() => readOverview(client)),
  };
  const publicResult = {
    workflow: "Portfolio home",
    data_statements_before: 12,
    data_statements_after: 2,
    before: await samples(publicBefore),
    after: await samples(() => readPublicPortfolio()),
  };
  const adminResult = {
    workflow: "Admin Home workspace",
    data_statements_before: 9,
    data_statements_after: 1,
    before: await samples(homeBefore),
    after: await samples(() =>
      readWorkspace(
        client,
        ["hero"],
        ["home", "hero", "resume", "engineering"],
      ),
    ),
  };
  const authResult = {
    workflow: "Auth own profile",
    data_statements_before: 1,
    data_statements_after: 1,
    after: await samples(() => readOwnProfile(client)),
  };
  const studioBoard = {
    workflow: "Studio Scratchpad page",
    data_statements_after: 3,
    after: await samples(() =>
      readBoard(
        client,
        "00000000-0000-4000-8000-000000000001",
        new URLSearchParams(),
      ),
    ),
  };
  const studioFinance = {
    workflow: "Studio Finance page",
    data_statements_after: 2,
    after: await samples(() =>
      readFinance(
        client,
        "00000000-0000-4000-8000-000000000001",
        new URLSearchParams(),
        "2026-10-01",
        1,
      ),
    ),
  };
  const studioPreferences = {
    workflow: "Studio preferences",
    data_statements_after: 1,
    after: await samples(() =>
      withUserDatabase("studio", client, (tx, id) =>
        readPreferences(tx, id, "files"),
      ),
    ),
  };
  for (const row of [
    publicResult,
    overviewResult,
    adminResult,
    authResult,
    studioBoard,
    studioFinance,
    studioPreferences,
  ]) {
    assert.ok(
      row.after.p95_ms < 100,
      `${row.workflow} exceeded the generous local SQL p95 smoke budget.`,
    );
    console.log(JSON.stringify(row));
  }
  console.log(
    "40 warm samples/workflow on the same local PostgreSQL, pool max=1. Includes transaction/role/claims overhead; excludes Auth/HTTP network, CDN and hosted pooler latency. No production speed claim.",
  );
}
