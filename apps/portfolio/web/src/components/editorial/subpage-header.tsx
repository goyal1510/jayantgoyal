import { applicationUrl } from "@jayantgoyal/web-urls";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { PortfolioNavigation } from "@/components/editorial/portfolio-navigation";
import type {
  PortfolioNavigationItem,
  PortfolioSectionContent,
} from "@/lib/portfolio/editorial-data";

export function EditorialSubpageHeader({
  brandLabel,
  navigation,
  contact,
}: {
  brandLabel: string;
  navigation: PortfolioNavigationItem[];
  contact?: PortfolioSectionContent;
}) {
  return (
    <header className="editorial-subpage-header">
      <div className="shell editorial-subpage-header__inner">
        <Link
          href="/"
          className={`monogram ${brandLabel.length > 10 ? "monogram--long-name" : ""}`}
          aria-label="Portfolio home"
        >
          {brandLabel}
        </Link>
        <PortfolioNavigation
          surface="subpage"
          ariaLabel="Portfolio navigation"
          items={navigation}
          contact={contact}
        />
        <div className="portfolio-header-actions">
          <Link
            className="editorial-subpage-header__contact"
            href="/contact"
            data-analytics-event="contact_intent"
            data-analytics-source="subpage_header"
            data-analytics-destination="contact_form"
          >
            {contact?.accent || contact?.supportingText || "Get in touch"}{" "}
            <ArrowDown aria-hidden="true" />
          </Link>
          <a
            className="portfolio-studio-link"
            href={applicationUrl(
              "studio",
              "/",
              process.env.NEXT_PUBLIC_STUDIO_URL,
            )}
          >
            Studio <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}
