import "server-only";
import {
  asc,
  desc,
  eq,
  getTableColumns,
  inArray,
  sql,
  type SQL,
} from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
type SupabaseClient = Parameters<typeof withUserDatabase>[1];
import {
  selectedColumns,
  jsonRows,
  type DatabaseTransaction,
} from "@jayantgoyal/database";
import { withUserDatabase } from "@jayantgoyal/web-auth/database";
import {
  PORTFOLIO_ADMIN_SELECT_COLUMNS,
  PORTFOLIO_BLOG_CMS_SELECT_COLUMNS,
} from "@jayantgoyal/portfolio-contracts";
import {
  portfolioHero,
  portfolioAbout,
  portfolioEducation,
  portfolioExperience,
  portfolioSkillCategories,
  portfolioSkills,
  portfolioWork,
  portfolioCertificates,
  portfolioContact,
  portfolioNavItems,
  portfolioSectionContent,
  portfolioBlogPosts,
} from "@jayantgoyal/database/schema";

const tables = {
  hero: portfolioHero,
  about: portfolioAbout,
  education: portfolioEducation,
  experience: portfolioExperience,
  skill_categories: portfolioSkillCategories,
  skills: portfolioSkills,
  work: portfolioWork,
  certificates: portfolioCertificates,
  contact: portfolioContact,
  nav_items: portfolioNavItems,
  section_content: portfolioSectionContent,
  blog_posts: portfolioBlogPosts,
};
export type ContentTable = keyof typeof tables;
const sorted = new Set([
  "education",
  "experience",
  "skill_categories",
  "skills",
  "work",
  "certificates",
  "nav_items",
]);
function tableFor(name: string): PgTable {
  if (!Object.hasOwn(tables, name)) throw new Error("Invalid table");
  return tables[name as ContentTable];
}
function selection(name: string) {
  return name === "blog_posts"
    ? PORTFOLIO_BLOG_CMS_SELECT_COLUMNS
    : PORTFOLIO_ADMIN_SELECT_COLUMNS[
        name as Exclude<ContentTable, "blog_posts">
      ];
}
function readQuery(
  tx: DatabaseTransaction,
  name: string,
  id?: string | null,
  workspace = false,
) {
  const table = tableFor(name),
    columns = getTableColumns(table);
  return tx
    .select(selectedColumns(table, selection(name)))
    .from(table)
    .where(id ? eq(columns.id!, id) : undefined)
    .orderBy(
      ...(id
        ? []
        : name === "blog_posts" && workspace
          ? [desc(columns.published_at!)]
          : sorted.has(name)
            ? [asc(columns.sort_order!)]
            : []),
    );
}
/** Reads only the metadata needed for the Quick tools queue under the existing IAM policy. */
export function readBlogQueue(client: SupabaseClient) {
  return withUserDatabase("admin", client, (tx) =>
    tx
      .select({
        id: portfolioBlogPosts.id,
        title: portfolioBlogPosts.title,
        is_published: portfolioBlogPosts.is_published,
        is_visible: portfolioBlogPosts.is_visible,
        published_at: portfolioBlogPosts.published_at,
      })
      .from(portfolioBlogPosts)
      .orderBy(
        asc(portfolioBlogPosts.is_published),
        desc(portfolioBlogPosts.updated_at),
        asc(portfolioBlogPosts.id),
      )
      .limit(20),
  );
}

/** Load one article under the caller's normal IAM/RLS session. */
export function readBlogPost(client: SupabaseClient, id: string) {
  return withUserDatabase(
    "admin",
    client,
    async (tx) => (await readQuery(tx, "blog_posts", id))[0] ?? null,
  );
}

function single(rows: unknown[]) {
  if (rows.length !== 1)
    return {
      data: null,
      error: { message: "Cannot coerce the result to a single JSON object" },
    };
  return { data: rows[0], error: null };
}
/** Preserve the existing route's validated table/payload boundary and IAM RLS. */
export async function contentOperation(
  client: SupabaseClient,
  name: string,
  operation: "read" | "create" | "update" | "delete",
  id?: string | null,
  body?: Record<string, unknown>,
) {
  try {
    return await withUserDatabase("admin", client, async (tx) => {
      const table = tableFor(name),
        columns = getTableColumns(table),
        fields = selectedColumns(table, selection(name));
      if (operation === "read") {
        const rows = await readQuery(tx, name, id);
        return id ? single(rows) : { data: rows, error: null };
      }
      if (operation === "create")
        return single(await tx.insert(table).values(body!).returning(fields));
      if (!id) throw new Error("ID is required");
      if (operation === "update")
        return single(
          await tx
            .update(table)
            .set(body!)
            .where(eq(columns.id!, id))
            .returning(fields),
        );
      await tx.delete(table).where(eq(columns.id!, id));
      return { data: null, error: null };
    });
  } catch {
    return { data: null, error: { message: "Unable to access content." } };
  }
}

/** Each workspace loads its content and presentation in one SQL statement. */
export function readWorkspace(
  client: SupabaseClient,
  names: ContentTable[],
  sectionKeys: string[],
) {
  return withUserDatabase("admin", client, async (tx) => {
    const fields: Record<string, SQL> = {};
    for (const name of names)
      fields[name] = jsonRows(readQuery(tx, name, null, true));
    fields.sections = jsonRows(
      tx
        .select(
          selectedColumns(
            portfolioSectionContent,
            PORTFOLIO_ADMIN_SELECT_COLUMNS.section_content,
          ),
        )
        .from(portfolioSectionContent)
        .where(inArray(portfolioSectionContent.section_key, sectionKeys)),
    );
    fields.navigation = jsonRows(
      tx
        .select(
          selectedColumns(
            portfolioNavItems,
            PORTFOLIO_ADMIN_SELECT_COLUMNS.nav_items,
          ),
        )
        .from(portfolioNavItems)
        .where(inArray(portfolioNavItems.section_id, sectionKeys)),
    );
    const [row] = await tx.select(fields).from(sql`(select 1) as root`);
    return row as Record<string, Record<string, unknown>[]>;
  });
}

/** Drizzle's relation query keeps category/skill joins under the same RLS context. */
export function readSkillCategories(client: SupabaseClient) {
  return withUserDatabase("admin", client, (tx) =>
    tx.query.portfolioSkillCategories.findMany({
      orderBy: [asc(portfolioSkillCategories.sort_order)],
      with: { skills: { orderBy: [asc(portfolioSkills.sort_order)] } },
    }),
  );
}

/** The overview's nine tables share one verified identity, transaction and query. */
export function readOverview(client: SupabaseClient) {
  return withUserDatabase("admin", client, async (tx) => {
    const names = [
      "hero",
      "about",
      "skills",
      "experience",
      "work",
      "contact",
      "blog_posts",
      "section_content",
      "nav_items",
    ] as const;
    const fields = Object.fromEntries(
      names.map((name) => [name, jsonRows(readQuery(tx, name))]),
    );
    const [row] = await tx.select(fields).from(sql`(select 1) as root`);
    const many = (name: (typeof names)[number]) => ({
      data: row![name] as Record<string, unknown>[],
      error: null,
    });
    const maybe = (name: (typeof names)[number]) => {
      const rows = many(name).data;
      return {
        data: rows.length === 1 ? rows[0]! : null,
        error:
          rows.length > 1
            ? { message: "Cannot coerce the result to a single JSON object" }
            : null,
      };
    };
    return [
      maybe("hero"),
      maybe("about"),
      many("skills"),
      many("experience"),
      many("work"),
      maybe("contact"),
      many("blog_posts"),
      many("section_content"),
      many("nav_items"),
    ] as const;
  });
}
