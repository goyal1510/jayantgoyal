import { notFound } from "next/navigation";
import { EditorialSubpageHeader } from "@/components/editorial/subpage-header";
import { getPortfolioShellData } from "@/lib/portfolio/editorial-server";
import { getLegalDocument } from "@/lib/legal/queries";
import { LegalArticle } from "./legal-article";
import type { PolicyKey } from "@jayantgoyal/web-auth/policy-contract";
import "./legal-document.css";

/** Policies use the same editorial header, reading columns and typography as Blog. */
export async function LegalDocumentPage({
  documentId,
}: {
  documentId: PolicyKey;
}) {
  const [{ release }, shell] = await Promise.all([
    getLegalDocument(documentId),
    getPortfolioShellData(),
  ]);
  if (!release) notFound();
  return (
    <main className="editorial-page">
      <EditorialSubpageHeader
        brandLabel={shell.brandLabel}
        navigation={shell.navigation}
        contact={shell.sectionContent.contact}
      />
      <div id="page-content" tabIndex={-1} />
      <LegalArticle
        release={release}
        documentId={documentId}
        profileName={shell.profile.name}
      />
    </main>
  );
}
