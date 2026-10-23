import {
  PORTFOLIO_BLOG_DETAIL_SELECT_COLUMNS,
  PORTFOLIO_BLOG_SELECT_COLUMNS,
  type PortfolioBlogDetailRecord,
  type PortfolioBlogListRecord,
} from "@jayantgoyal/portfolio-contracts";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type BlogPost = PortfolioBlogDetailRecord;
export type BlogListPost = PortfolioBlogListRecord;

async function loadPublishedBlogPosts(): Promise<BlogListPost[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .schema("portfolio")
    .from("blog_posts")
    .select(PORTFOLIO_BLOG_SELECT_COLUMNS)
    .eq("is_published", true)
    .eq("is_visible", true)
    .order("published_at", { ascending: false });

  if (error) throw new Error(`Unable to load Blog posts: ${error.message}`);
  return (data ?? []) as BlogListPost[];
}

const getCachedPublishedBlogPosts = unstable_cache(
  loadPublishedBlogPosts,
  ["portfolio-published-blog"],
  { revalidate: 60, tags: ["portfolio-blog"] },
);

export const getPublishedBlogPosts = cache(getCachedPublishedBlogPosts);

async function loadBlogPostBySlug(
  slug: string,
): Promise<BlogPost | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .schema("portfolio")
    .from("blog_posts")
    .select(PORTFOLIO_BLOG_DETAIL_SELECT_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .eq("is_visible", true)
    .maybeSingle();

  if (error) throw new Error(`Unable to load Blog post: ${error.message}`);
  return (data as BlogPost | null) ?? null;
}

const getCachedBlogPostBySlug = unstable_cache(
  loadBlogPostBySlug,
  ["portfolio-blog-detail"],
  { revalidate: 60, tags: ["portfolio-blog"] },
);

export const getBlogPostBySlug = cache(getCachedBlogPostBySlug);
