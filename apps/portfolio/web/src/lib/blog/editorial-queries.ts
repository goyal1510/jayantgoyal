import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import {
  PORTFOLIO_BLOG_PREVIEW_SELECT_COLUMNS,
  readStringArray,
  type PortfolioBlogPreviewRow,
} from "@jayantgoyal/portfolio-contracts";

import { formatEditorialDate } from "@/lib/blog/date";
import type { BlogPreview } from "@/lib/portfolio/editorial-data";

async function loadPublishedBlogPreviews(): Promise<BlogPreview[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Portfolio Supabase environment is not configured");
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase
    .schema("portfolio")
    .from("blog_posts")
    .select(PORTFOLIO_BLOG_PREVIEW_SELECT_COLUMNS)
    .eq("is_published", true)
    .eq("is_visible", true)
    .order("published_at", { ascending: false })
    .limit(3);

  if (error)
    throw new Error(`Unable to load Blog previews: ${error.message}`);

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

export const getPublishedBlogPreviews = cache(
  getCachedPublishedBlogPreviews,
);
