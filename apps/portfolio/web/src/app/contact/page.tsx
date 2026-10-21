import type { Metadata } from "next";

import { ContactSection } from "@/components/editorial/contact-section";
import { EditorialSubpageHeader } from "@/components/editorial/subpage-header";
import { resolveContactContext } from "@/lib/contact/context";
import { getEditorialPortfolioData } from "@/lib/portfolio/editorial-server";
import { buildPublicPageMetadata } from "@/lib/seo/config";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { sectionContent } = await getEditorialPortfolioData();
  return buildPublicPageMetadata({
    title: "Contact",
    description: sectionContent.contact.description,
    pathname: "/contact",
  });
}

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{
    project?: string | string[];
    source?: string | string[];
  }>;
}) {
  const portfolio = await getEditorialPortfolioData();
  const contactContext = resolveContactContext(
    await searchParams,
    portfolio.work,
  );

  return (
    <main className="editorial-page">
      <EditorialSubpageHeader
        brandLabel={portfolio.profile.name}
        navigation={portfolio.navigation}
        contact={portfolio.sectionContent.contact}
      />
      <div id="page-content" tabIndex={-1} />
      <ContactSection
        profile={portfolio.profile}
        content={portfolio.sectionContent.contact}
        contactContext={contactContext}
        headingLevel="h1"
      />
    </main>
  );
}
