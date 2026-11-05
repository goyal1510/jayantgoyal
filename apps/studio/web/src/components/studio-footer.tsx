import Link from "next/link";

import { PERSON_BRAND } from "@jayantgoyal/web-brand";
import { portfolioUrl } from "@/lib/platform/urls";

/** Persistent footer aligned with the sidebar account row while content scrolls. */
export function StudioFooter() {
  return (
    <footer className="flex h-[var(--studio-footer-height)] shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-border px-4 py-1 text-xs text-muted-foreground sm:px-6 lg:px-8 xl:px-10">
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-4">
        <Link
          href="/terms-conditions"
          className="rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          Terms &amp; Conditions
        </Link>
        <a
          href={portfolioUrl("/contact")}
          className="rounded-sm hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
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
