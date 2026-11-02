import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { buildPublicArticleMetadata } from "@jayantgoyal/web-seo";

import { getBlogPostBySlug, getPublishedBlogPosts } from "@/lib/blog/queries";
import { getPortfolioShellData } from "@/lib/portfolio/editorial-server";
import { DEFAULT_OG_IMAGE, PERSON_NAME, SITE_URL } from "@/lib/seo/config";

import { BlogContent } from "./blog-content";

import { normalizeSeoDate, serializeJsonLd } from "@/lib/seo/structured-data";

export const revalidate = 60;

export async function generateStaticParams() {
  const posts = await getPublishedBlogPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) notFound();

  return buildPublicArticleMetadata({
    appId: "portfolio",
    siteUrl: SITE_URL,
    title: post.title,
    description: post.excerpt ?? "",
    pathname: `/blog/${slug}`,
    image: post.cover_image ?? DEFAULT_OG_IMAGE,
    publishedTime: normalizeSeoDate(post.published_at),
    modifiedTime: normalizeSeoDate(post.updated_at),
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, publishedPosts, shell] = await Promise.all([
    getBlogPostBySlug(slug),
    getPublishedBlogPosts(),
    getPortfolioShellData(),
  ]);

  if (!post) notFound();
  if (!shell.sectionContent.article.isVisible) notFound();

  const currentIndex = publishedPosts.findIndex(
    (publishedPost) => publishedPost.slug === post.slug,
  );
  const nextPost =
    currentIndex >= 0 ? (publishedPosts[currentIndex + 1] ?? null) : null;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: post.cover_image,
    datePublished: normalizeSeoDate(post.published_at),
    dateModified: normalizeSeoDate(post.updated_at),
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: PERSON_NAME,
      url: `${SITE_URL}/about`,
    },
    mainEntityOfPage: `${SITE_URL}/blog/${slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
      />
      <BlogContent
        post={post}
        nextPost={nextPost}
        brandLabel={shell.brandLabel}
        navigation={shell.navigation}
        profileName={shell.profile.name}
        articleContent={shell.sectionContent.article}
        contactCta={
          shell.sectionContent.contact.supportingText ||
          shell.sectionContent.contact.accent
        }
        contactContent={shell.sectionContent.contact}
      />
    </>
  );
}
