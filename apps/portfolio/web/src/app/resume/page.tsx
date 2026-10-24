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
          <h1>{content.headline}</h1>
          <div className="editorial-resume__copy">
            <p>{content.description}</p>
            <div className="editorial-resume__actions">
              <a
                href={resumeHref}
                download="Jayant_Goyal_Full_Stack_Software_Engineer.pdf"
                data-analytics-event="file_download"
                data-analytics-source="resume_page"
                data-analytics-content-type="resume_pdf"
                data-analytics-item-name={`${PERSON_BRAND.name} resume`}
              >
                Download PDF <ArrowDownToLine aria-hidden="true" />
              </a>
              <Link href="/about#experience">
                View experience <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="shell editorial-resume__viewer">
        <div className="editorial-resume__viewer-heading">
          <span className="section-index">
            {content.accent || "PDF preview"}
          </span>
          <p>
            {content.supportingText ||
              "Read the current PDF here or download a copy for later."}
          </p>
        </div>
        <ResumePreview
          src={resumeHref}
          title={`${PERSON_BRAND.name} resume PDF`}
        />
      </section>
    </main>
  );
}
