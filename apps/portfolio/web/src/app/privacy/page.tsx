import { LegalDocumentPage } from "@/components/legal/legal-document-page";
import { LEGAL_DOCUMENTS } from "@/lib/legal/documents";
import { buildPublicPageMetadata } from "@/lib/seo/config";

export const metadata = buildPublicPageMetadata({
  title: LEGAL_DOCUMENTS.privacy.title,
  description: LEGAL_DOCUMENTS.privacy.description,
  pathname: "/privacy",
});

export default function Page() {
  return <LegalDocumentPage documentId="privacy" />;
}
