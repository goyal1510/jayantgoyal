import { PERSON_BRAND } from "@jayantgoyal/web-brand";
import { applicationUrl } from "@jayantgoyal/web-urls";

import { cn } from "../lib/utils";

/** Common footer for application shells and Auth's standalone entry flows. */
export function ApplicationFooter({ className }: { className?: string }) {
  const linkClassName =
    "rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

  return (
    <footer
      className={cn(
        "flex h-[var(--application-footer-height)] shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-border px-4 py-1 text-xs text-muted-foreground sm:px-6",
        className,
      )}
    >
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-4">
        <a
          href={applicationUrl(
            "studio",
            "/terms-conditions",
            process.env.NEXT_PUBLIC_STUDIO_URL,
          )}
          className={linkClassName}
        >
          Terms &amp; Conditions
        </a>
        <a
          href={applicationUrl(
            "portfolio",
            "/contact",
            process.env.NEXT_PUBLIC_PORTFOLIO_URL,
          )}
          className={linkClassName}
        >
          Contact
        </a>
      </nav>
      <span>
        © {new Date().getFullYear()} {PERSON_BRAND.name}
      </span>
    </footer>
  );
}
