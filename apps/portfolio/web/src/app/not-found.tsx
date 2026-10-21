import { EditorialButton } from "@/components/editorial/editorial-button";
import { EditorialSubpageHeader } from "@/components/editorial/subpage-header";
import { getPortfolioShellData } from "@/lib/portfolio/editorial-server";

export default async function NotFound() {
  const shell = await getPortfolioShellData();
  const content = shell.sectionContent.studio;

  return (
    <main className="editorial-page">
      <EditorialSubpageHeader
        brandLabel={shell.brandLabel}
        navigation={shell.navigation}
        contact={shell.sectionContent.contact}
      />
      <section
        className="shell editorial-not-found"
        id="page-content"
        tabIndex={-1}
      >
        <span className="section-index">{content.eyebrow || "404"}</span>
        <h1>{content.headline}</h1>
        <p>{content.description}</p>
        <div className="editorial-not-found__actions">
          <EditorialButton href="/">{content.accent}</EditorialButton>
          <EditorialButton href="/writing">
            {content.supportingText}
          </EditorialButton>
        </div>
      </section>
    </main>
  );
}
