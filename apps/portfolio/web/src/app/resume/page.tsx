import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArrowDownToLine } from "lucide-react";
import { PERSON_BRAND } from "@jayantgoyal/web-brand";

import { EditorialSubpageHeader } from "@/components/editorial/subpage-header";
import { ResumePreloader } from "@/components/editorial/resume-preloader";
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
      <ResumePreloader />
      <EditorialSubpageHeader
        brandLabel={shell.brandLabel}
        navigation={shell.navigation}
        contact={shell.sectionContent.contact}
      />
      <div id="page-content" tabIndex={-1} />
      <section className="shell editorial-page-hero editorial-resume-hero">
        <div>
          <h1>Résumé</h1>
          <a
            href={resumeHref}
            className="resume-download"
            aria-label="Download résumé PDF"
            download="Jayant_Goyal_Full_Stack_Software_Engineer.pdf"
            data-analytics-event="file_download"
            data-analytics-source="resume_page"
            data-analytics-content-type="resume_pdf"
            data-analytics-item-name={`${PERSON_BRAND.name} resume`}
          >
            Download
            <ArrowDownToLine aria-hidden="true" />
          </a>
        </div>
      </section>
      <ResumePreview title={`${PERSON_BRAND.name} résumé`} />
    </main>
  );
}
