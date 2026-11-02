import { applicationOrigin, isApplicationHost } from "@jayantgoyal/web-urls";

export const RETIRED_BLOG_SLUGS = [
  "how-i-built-a-live-resume-download-with-google-docs-next-js-and-vercel",
  "fixing-google-indexing-seo",
  "introducing-jayantgoyal-com",
] as const;

/** Render legacy CMS links at their canonical destination without editing prose or external URLs. */
export function canonicalEditorialHref(href: string | undefined) {
  if (!href) return href;
  const relative = href.startsWith("/") && !href.startsWith("//");
  if (!relative && !/^https?:\/\//i.test(href) && !href.startsWith("//"))
    return href;
  try {
    const url = new URL(href, applicationOrigin("portfolio"));
    if (!relative && !isApplicationHost("portfolio", url.hostname)) return href;
    if (url.pathname !== "/writing" && !url.pathname.startsWith("/writing/"))
      return href;
    const slug = url.pathname.slice("/writing/".length).replace(/\/$/, "");
    const retired = RETIRED_BLOG_SLUGS.some((item) => item === slug);
    const pathname = retired
      ? "/blog"
      : url.pathname.replace(/^\/writing/, "/blog");
    return `${pathname}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}
