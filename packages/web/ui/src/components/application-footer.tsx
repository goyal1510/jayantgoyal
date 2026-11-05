import { ArrowUpRight } from "lucide-react";
import { PERSON_BRAND } from "@jayantgoyal/web-brand";
import { applicationUrl } from "@jayantgoyal/web-urls";
import { cn } from "../lib/utils";
import { CookiePreferencesButton } from "./privacy-controls";

const portfolioUrl = (path: string) =>
  applicationUrl("portfolio", path, process.env.NEXT_PUBLIC_PORTFOLIO_URL);

function BuiltBy() {
  return (
    <a className="legal-built-by" href={portfolioUrl("/")}>
      Built by {PERSON_BRAND.name}
      <ArrowUpRight size={13} aria-hidden="true" />
    </a>
  );
}

/** One quiet, centred footer row; narrow layouts open the same legal/privacy controls. */
export function ApplicationFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("application-footer", className)}>
      <div className="legal-footer-inner">
        <nav className="legal-footer-links" aria-label="Footer">
          <a href={portfolioUrl("/contact")}>Contact</a>
          <a href={portfolioUrl("/terms")}>Terms &amp; Conditions</a>
          <a href={portfolioUrl("/privacy")}>Privacy Policy</a>
          <CookiePreferencesButton />
          <BuiltBy />
          <span className="legal-copyright">© {new Date().getFullYear()}</span>
        </nav>
        <div className="legal-footer-compact">
          <BuiltBy />
          <CookiePreferencesButton compact />
        </div>
      </div>
    </footer>
  );
}
