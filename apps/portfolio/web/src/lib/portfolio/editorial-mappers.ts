import {
  isSkillProficiency,
  formatExperienceTotal,
  readPersonalInfo,
  readWorkCaseStudy,
  readSocialLinks,
  readStringArray,
  PORTFOLIO_SECTION_KEYS,
  normalizeSectionLabels,
  type PortfolioAboutPublicRow as AboutRow,
  type PortfolioCertificatePublicRow as CertificateRow,
  type PortfolioContactPublicRow as ContactRow,
  type PortfolioHeroPublicRow as HeroRow,
  type PortfolioNavigationPublicRow as NavigationRow,
  type PortfolioWorkPublicRow as WorkRow,
  type PortfolioSectionContentPublicRow as SectionContentRow,
} from "@jayantgoyal/portfolio-contracts";
import { PERSON_BRAND } from "@jayantgoyal/web-brand";
import type {
  PortfolioAbout,
  PortfolioCredential,
  PortfolioNavigationItem,
  PortfolioProfile,
  PortfolioWork,
  PortfolioSectionContentMap,
  PortfolioSocialLink,
  WorkTone,
  SkillProficiency,
} from "./editorial-data";

const DEPLOYED_WORK_IMAGE_GALLERIES: Record<string, string[]> = {
  portfolio: ["/images/portfolio-light-desktop.png"],
  studio: [
    "/images/studio-home-light-desktop.png",
    "/images/studio-products-light-desktop.png",
  ],
  admin: ["/images/admin-light-desktop.png"],
  auth: [
    "/images/auth-security-light-desktop.png",
    "/images/auth-providers-light-desktop.png",
  ],
  "identity-sso": [
    "/images/auth-security-light-desktop.png",
    "/images/auth-providers-light-desktop.png",
  ],
};

function mapSocials(value: unknown): PortfolioSocialLink[] {
  return readSocialLinks(value).map((row) => ({
    label: row.label,
    href: row.href,
    iconKey: row.icon_key,
  }));
}

/** Reject unsupported CMS proficiency values instead of silently inventing a level. */
export function mapProficiency(value: string): SkillProficiency {
  if (isSkillProficiency(value)) return value;

  throw new Error(`Unsupported skill proficiency: ${value}`);
}

/** CMS image selection takes precedence; bundled galleries only extend their own known assets. */
export function mapWork(row: WorkRow, index: number): PortfolioWork {
  const tones: WorkTone[] = ["paper", "ink", "signal"];
  const caseStudy = row.case_study_published
    ? readWorkCaseStudy(row.case_study)
    : null;
  const deployed = DEPLOYED_WORK_IMAGE_GALLERIES[row.slug];
  const images = deployed?.includes(row.image_url)
    ? [row.image_url, ...deployed.filter((source) => source !== row.image_url)]
    : [row.image_url];

  return {
    id: row.slug,
    title: row.name,
    eyebrow: row.eyebrow,
    summary: row.short_description,
    impact: row.impact,
    role: row.contribution,
    year: row.year_label,
    image: images[0] ?? row.image_url,
    images,
    imageAlt: (row.image_alt ?? "").trim() || `${row.name} product screenshot`,
    href: row.live_link,
    github: row.github_link,
    tags: readStringArray(row.tags),
    tone: tones[index % tones.length] ?? "paper",
    caseStudy: caseStudy
      ? {
          problem: caseStudy.problem,
          solution: caseStudy.solution,
          architecture: caseStudy.architecture,
          decisions: caseStudy.decisions,
          security: caseStudy.security,
          tradeoffs: caseStudy.tradeoffs,
          outcome: caseStudy.outcome,
          nextImprovement: caseStudy.next_improvement,
        }
      : null,
  };
}

export function mapCredential(row: CertificateRow): PortfolioCredential {
  return {
    name: row.name,
    issuer: row.issuer,
    category: row.category,
    description: row.description,
    issuedAt: row.issued_at,
    credentialId: row.credential_id,
    credentialUrl: row.credential_url,
    href: row.document_url,
    image: row.preview_url,
    imageAlt: (row.image_alt ?? "").trim() || `${row.name} credential`,
  };
}

/** Public identity comes from the registry; introduction and positioning stay CMS-owned. */
export function mapProfile(
  hero: HeroRow,
  contact: ContactRow,
): PortfolioProfile {
  const socials = mapSocials(contact.socials);
  const github =
    socials.find((social) =>
      `${social.label} ${social.iconKey}`.toLowerCase().includes("github"),
    )?.href ?? `https://github.com/${hero.github_username}`;

  return {
    name: PERSON_BRAND.name,
    role: hero.role,
    headline: hero.headline,
    introduction: hero.blurb,
    focus: hero.tagline,
    currentRole: hero.current_title,
    availability: hero.availability,
    resume: hero.resume_url,
    githubUsername: hero.github_username,
    github,
    seoTitle: `${PERSON_BRAND.name} | ${hero.role}`,
    seoDescription: hero.seo_description,
    location: contact.location,
    email: contact.email,
    phone: contact.phone,
    socials,
  };
}

/** Insert the calculated duration once, replacing any obsolete manually entered total. */
export function mapAbout(row: AboutRow, totalMonths: number): PortfolioAbout {
  return {
    headline: row.headline,
    objective: row.objective,
    lead: row.summary,
    story: readStringArray(row.story),
    facts: [
      { label: "Experience", value: formatExperienceTotal(totalMonths) },
      ...readPersonalInfo(row.personal).filter(
        (fact) => fact.label.trim().toLowerCase() !== "experience",
      ),
    ],
  };
}

export function mapNavigation(
  rows: NavigationRow[],
): PortfolioNavigationItem[] {
  return rows.map((row) => ({
    key: row.section_id,
    label: row.label,
    note: row.note ?? row.label,
  }));
}

/** Require the complete section contract, including presentation for hidden sections. */
export function mapSectionContent(
  rows: SectionContentRow[],
): PortfolioSectionContentMap {
  const rowsByKey = new Map(rows.map((row) => [row.section_key, row]));

  return Object.fromEntries(
    PORTFOLIO_SECTION_KEYS.map((key) => {
      const row = rowsByKey.get(key);
      if (!row) throw new Error(`Missing CMS section copy: ${key}`);

      return [
        key,
        {
          eyebrow: row.eyebrow,
          headline: row.headline ?? "",
          accent: row.accent ?? "",
          description: row.description ?? "",
          supportingText: row.supporting_text ?? "",
          labels: normalizeSectionLabels(row.labels) ?? {},
          isVisible: row.is_visible,
        },
      ];
    }),
  ) as PortfolioSectionContentMap;
}
