import { LegalDocumentPage } from "@/components/legal/legal-document-page";
import { LEGAL_DOCUMENTS } from "@/lib/legal/documents";
import { buildPublicPageMetadata } from "@/lib/seo/config";

export const metadata = buildPublicPageMetadata({
  title: LEGAL_DOCUMENTS.terms.title,
  description: LEGAL_DOCUMENTS.terms.description,
  pathname: "/terms",
});

export default function Page() {
  return <LegalDocumentPage documentId="terms" />;
}
