import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { PERSON_BRAND } from "@jayantgoyal/web-brand";

import { EditorialSubpageHeader } from "@/components/editorial/subpage-header";
import { ResumePreview } from "@/components/editorial/resume-preview";
import { getPortfolioShellData } from "@/lib/portfolio/editorial-server";
import { buildPublicPageMetadata } from "@/lib/seo/config";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { sectionContent } = await getPortfolioShellData();
  return buildPublicPageMetadata({
    title: "Resume",
    description: sectionContent.resume.description,
    pathname: "/resume",
  });
}

export default async function ResumePage() {
  const shell = await getPortfolioShellData();
  const content = shell.sectionContent.resume;
  if (!content.isVisible) notFound();
  const resumeHref = "/api/resume";

  return (
    <main className="editorial-page">
      <EditorialSubpageHeader
        brandLabel={shell.brandLabel}
        navigation={shell.navigation}
        contact={shell.sectionContent.contact}
      />
      <div id="page-content" tabIndex={-1} />
      <section className="shell editorial-page-hero editorial-resume-hero">
        <div>
          <h1>
            <span className="resume-desktop-only">{content.headline}</span>
            <span className="resume-mobile-only">Résumé</span>
          </h1>
          <div className="editorial-resume__actions">
            <a
              href={resumeHref}
              aria-label="Download résumé PDF"
              download="Jayant_Goyal_Full_Stack_Software_Engineer.pdf"
              data-analytics-event="file_download"
              data-analytics-source="resume_page"
              data-analytics-content-type="resume_pdf"
              data-analytics-item-name={`${PERSON_BRAND.name} resume`}
            >
              <span>
                Download<span className="resume-desktop-only"> PDF</span>
              </span>
              <ArrowDownToLine aria-hidden="true" />
            </a>
            <Link href="/about#experience" className="resume-desktop-only">
              View experience <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
      <ResumePreview
        src={resumeHref}
        title={`${PERSON_BRAND.name} resume PDF`}
      />
    </main>
  );
}
