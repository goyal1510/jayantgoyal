import {
  type PortfolioBlogDetailRecord,
  type PortfolioBlogListRecord,
} from "@jayantgoyal/portfolio-contracts";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { readPublishedPosts, readPublishedPost } from "./database";

export type BlogPost = PortfolioBlogDetailRecord;
export type BlogListPost = PortfolioBlogListRecord;

async function loadPublishedBlogPosts(): Promise<BlogListPost[]> {
  return readPublishedPosts();
}

const getCachedPublishedBlogPosts = unstable_cache(
  loadPublishedBlogPosts,
  ["portfolio-published-blog"],
  { revalidate: 60, tags: ["portfolio-blog"] },
);

export const getPublishedBlogPosts = cache(getCachedPublishedBlogPosts);

async function loadBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  return readPublishedPost(slug);
}

const getCachedBlogPostBySlug = unstable_cache(
  loadBlogPostBySlug,
  ["portfolio-blog-detail"],
  { revalidate: 60, tags: ["portfolio-blog"] },
);

export const getBlogPostBySlug = cache(getCachedBlogPostBySlug);
