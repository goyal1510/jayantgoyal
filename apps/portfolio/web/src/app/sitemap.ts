import type { MetadataRoute } from "next";

import { getPublishedBlogPosts } from "@/lib/blog/queries";
import { getEditorialPortfolioData } from "@/lib/portfolio/editorial-server";
import { SITE_URL } from "@/lib/seo/config";

import { normalizeSeoDate } from "@/lib/seo/structured-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, portfolio] = await Promise.all([
    getPublishedBlogPosts(),
    getEditorialPortfolioData(),
  ]);
  const publishedWork = portfolio.work.filter((project) => project.caseStudy);

  return [
    {
      url: SITE_URL,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/blog`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/work`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/resume`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/contact`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/analytics`,
      changeFrequency: "daily",
      priority: 0.6,
    },
    ...["terms", "privacy", "cookies"].map((path) => ({
      url: `${SITE_URL}/${path}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: normalizeSeoDate(post.updated_at),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...publishedWork.map((project) => ({
      url: `${SITE_URL}/work/${project.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ];
}
