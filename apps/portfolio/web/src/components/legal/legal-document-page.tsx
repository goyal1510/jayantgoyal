import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PERSON_BRAND } from "@jayantgoyal/web-brand";
import { applicationUrl } from "@jayantgoyal/web-urls";
import { CookiePreferencesButton } from "@jayantgoyal/web-ui/privacy-controls";
import {
  LEGAL_DOCUMENTS,
  LEGAL_UPDATED,
  type LegalDocumentId,
} from "@/lib/legal/documents";
import "./legal-document.css";

/** Public policy pages render without an account or a database lookup. */
export function LegalDocumentPage({
  documentId,
}: {
  documentId: LegalDocumentId;
}) {
  const document = LEGAL_DOCUMENTS[documentId];
  return (
    <main id="page-content" className="legal-document shell" tabIndex={-1}>
      <header className="legal-document__nav">
        <Link href="/">
          <ArrowLeft size={15} />
          {PERSON_BRAND.name}
        </Link>
        <span>Legal &amp; privacy</span>
      </header>
      <nav aria-label="Policy navigation" className="legal-document__tabs">
        {(["terms", "privacy", "cookies"] as const).map((id) => (
          <Link
            key={id}
            href={`/${id}`}
            aria-current={documentId === id ? "page" : undefined}
          >
            {LEGAL_DOCUMENTS[id].title}
          </Link>
        ))}
      </nav>
      <article>
        <p className="legal-document__date">Updated {LEGAL_UPDATED}</p>
        <h1>{document.title}</h1>
        <p className="legal-document__intro">{document.description}</p>
        <nav aria-label="On this page" className="legal-document__contents">
          {document.sections.map((section, i) => (
            <a href={`#section-${i + 1}`} key={section.title}>
              {section.title}
            </a>
          ))}
        </nav>
        {document.sections.map((section, i) => (
          <section id={`section-${i + 1}`} key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}
        {documentId === "terms" && (
          <p>
            <a
              href={applicationUrl(
                "studio",
                "/terms-conditions",
                process.env.NEXT_PUBLIC_STUDIO_URL,
              )}
            >
              Read the existing Studio account terms <ArrowUpRight size={13} />
            </a>
          </p>
        )}
        <aside className="legal-document__contact">
          <h2>Questions or a privacy request?</h2>
          <p>
            Use the Contact page and mention the product and request. Never
            include passwords, session cookies or recovery codes.
          </p>
          <Link href="/contact">
            Contact Jayant <ArrowUpRight size={14} />
          </Link>
          <CookiePreferencesButton />
        </aside>
      </article>
    </main>
  );
}
