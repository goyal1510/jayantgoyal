import type { Metadata } from "next";

import { PortfolioExperience } from "@/components/editorial/portfolio-experience";
import { getPublishedBlogPreviews } from "@/lib/blog/editorial-queries";
import { getEditorialPortfolioData } from "@/lib/portfolio/editorial-server";
import { DEFAULT_OG_IMAGE, DEFAULT_OG_IMAGE_METADATA } from "@/lib/seo/config";

import { buildPersonJsonLd, serializeJsonLd } from "@/lib/seo/structured-data";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getEditorialPortfolioData();

  return {
    title: { absolute: profile.seoTitle },
    description: profile.seoDescription,
    alternates: { canonical: "/" },
    openGraph: {
      title: profile.seoTitle,
      description: profile.seoDescription,
      url: "/",
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: DEFAULT_OG_IMAGE_METADATA.width,
          height: DEFAULT_OG_IMAGE_METADATA.height,
          type: DEFAULT_OG_IMAGE_METADATA.type,
          alt: DEFAULT_OG_IMAGE_METADATA.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: profile.seoTitle,
      description: profile.seoDescription,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function PortfolioPage() {
  const [portfolio, publishedPosts] = await Promise.all([
    getEditorialPortfolioData(),
    getPublishedBlogPreviews(),
  ]);
  const personJsonLd = buildPersonJsonLd(portfolio.profile);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(personJsonLd) }}
      />
      <PortfolioExperience data={portfolio} blogPosts={publishedPosts} />
    </>
  );
}
