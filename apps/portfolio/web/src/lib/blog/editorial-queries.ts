import { readPublishedPreviews } from "./database";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import {
  readStringArray,
  type PortfolioBlogPreviewRow,
} from "@jayantgoyal/portfolio-contracts";

import { formatEditorialDate } from "@/lib/blog/date";
import type { BlogPreview } from "@/lib/portfolio/editorial-data";

async function loadPublishedBlogPreviews(): Promise<BlogPreview[]> {
  const data = await readPublishedPreviews();

  return ((data ?? []) as PortfolioBlogPreviewRow[]).map((post) => ({
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? "Read the latest note from the workbench.",
    date: formatEditorialDate(post.published_at, "short") ?? "Published",
    tags: readStringArray(post.tags),
  }));
}

const getCachedPublishedBlogPreviews = unstable_cache(
  loadPublishedBlogPreviews,
  ["portfolio-blog-previews"],
  { revalidate: 60, tags: ["portfolio-blog"] },
);

export const getPublishedBlogPreviews = cache(getCachedPublishedBlogPreviews);
