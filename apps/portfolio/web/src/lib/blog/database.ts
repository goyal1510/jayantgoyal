import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { selectedColumns } from "@jayantgoyal/database";
import { portfolioBlogPosts as posts } from "@jayantgoyal/database/schema";
import { withPublicDatabase } from "@jayantgoyal/web-auth/database";
import {
  PORTFOLIO_BLOG_SELECT_COLUMNS,
  PORTFOLIO_BLOG_DETAIL_SELECT_COLUMNS,
  PORTFOLIO_BLOG_PREVIEW_SELECT_COLUMNS,
  type PortfolioBlogListRecord,
  type PortfolioBlogDetailRecord,
  type PortfolioBlogPreviewRow,
} from "@jayantgoyal/portfolio-contracts";

export function readPublishedPosts() {
  return withPublicDatabase((tx) =>
    tx
      .select(selectedColumns(posts, PORTFOLIO_BLOG_SELECT_COLUMNS))
      .from(posts)
      .where(and(eq(posts.is_published, true), eq(posts.is_visible, true)))
      .orderBy(desc(posts.published_at)),
  ) as unknown as Promise<PortfolioBlogListRecord[]>;
}
export function readPublishedPreviews() {
  return withPublicDatabase((tx) =>
    tx
      .select(selectedColumns(posts, PORTFOLIO_BLOG_PREVIEW_SELECT_COLUMNS))
      .from(posts)
      .where(and(eq(posts.is_published, true), eq(posts.is_visible, true)))
      .orderBy(desc(posts.published_at))
      .limit(3),
  ) as unknown as Promise<PortfolioBlogPreviewRow[]>;
}
export function readPublishedPost(slug: string) {
  return withPublicDatabase(async (tx) => {
    const [row] = await tx
      .select(selectedColumns(posts, PORTFOLIO_BLOG_DETAIL_SELECT_COLUMNS))
      .from(posts)
      .where(
        and(
          eq(posts.slug, slug),
          eq(posts.is_published, true),
          eq(posts.is_visible, true),
        ),
      );
    return (row as PortfolioBlogDetailRecord | undefined) ?? null;
  });
}
