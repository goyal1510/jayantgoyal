import { DEFAULT_OG_IMAGE, PERSON_NAME, SITE_URL } from "./config";

/** Describe the published study itself, without inventing dates or product ratings. */
export function buildCaseStudyJsonLd(project: {
  id: string;
  title: string;
  summary: string;
  image: string;
}) {
  const url = `${SITE_URL}/work/${project.id}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    headline: project.title,
    description: project.summary,
    image: new URL(project.image || DEFAULT_OG_IMAGE, SITE_URL).toString(),
    url,
    mainEntityOfPage: url,
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: PERSON_NAME,
      url: `${SITE_URL}/about`,
    },
  };
}

/** One identity connects the homepage, author biography and published articles. */
export function buildPersonJsonLd(profile: {
  role: string;
  socials: ReadonlyArray<{ href: string }>;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${SITE_URL}/#person`,
    name: PERSON_NAME,
    url: SITE_URL,
    jobTitle: profile.role,
    image: new URL(DEFAULT_OG_IMAGE, SITE_URL).toString(),
    sameAs: profile.socials.map((social) => social.href),
  };
}

/** Omit unknown dates; normalize timestamp strings before XML/metadata output. */
export function normalizeSeoDate(value: string | null | undefined) {
  if (!value) return undefined;
  const normalized = value
    .trim()
    .replace(" ", "T")
    .replace(/(T.*[+-]\d{2})$/, "$1:00");
  if (
    !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(
      normalized,
    )
  ) {
    return undefined;
  }
  const date = new Date(normalized);
  return Number.isFinite(date.getTime()) ? date.toISOString() : undefined;
}

/** CMS text must never terminate its containing HTML script element. */
export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
