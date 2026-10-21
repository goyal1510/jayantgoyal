import type {
  PortfolioTable,
  PortfolioWorkCaseStudy,
  PortfolioPersonalInfo,
  PortfolioPrinciple,
  PortfolioSocialLink,
  SkillProficiency,
} from "./portfolio";
import { PORTFOLIO_TABLES } from "./portfolio";
import { isExperienceDate } from "./experience-dates";
import { PORTFOLIO_SECTION_KEYS, type PortfolioSectionKey } from "./sections";
import {
  PORTFOLIO_GENERATED_KEYS,
  PORTFOLIO_REQUIRED_CREATE_KEYS,
  PORTFOLIO_URL_KEYS,
  PORTFOLIO_WRITE_KEYS,
} from "./write-policy";

export type PortfolioWriteOperation = "create" | "update";

/** Accept absolute web URLs and same-site paths used by uploaded assets. */
export function isValidPublicUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.trim() === "") return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidLinkedInProfileUrl(value: unknown): value is string {
  if (!isValidPublicUrl(value) || value.startsWith("/")) return false;

  const url = new URL(value);
  const hostname = url.hostname.toLowerCase();

  return (
    url.protocol === "https:" &&
    (hostname === "linkedin.com" || hostname.endsWith(".linkedin.com")) &&
    /^\/(?:company|in)\/[^/]+\/?$/.test(url.pathname)
  );
}

export function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

export function readStringArray(value: unknown): string[] {
  return isStringArray(value) ? value : [];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Validate the structural boundary shared by every Admin Portfolio write.
 * Database CHECK constraints remain the final authority for field semantics;
 * this guard prevents accidental table drift and generated-column writes before
 * a service-role request reaches Supabase.
 */
export function validatePortfolioWriteInput(
  table: string,
  value: unknown,
  operation: PortfolioWriteOperation,
): string[] {
  if (!PORTFOLIO_TABLES.includes(table as PortfolioTable)) {
    return [`Unknown Portfolio table: ${table}`];
  }

  if (!isRecord(value) || Array.isArray(value)) {
    return ["Payload must be a JSON object"];
  }

  const portfolioTable = table as PortfolioTable;
  const errors: string[] = [];
  const allowedKeys = PORTFOLIO_WRITE_KEYS[portfolioTable];
  const allowedSet = new Set(allowedKeys);

  for (const key of Object.keys(value)) {
    if ((PORTFOLIO_GENERATED_KEYS as readonly string[]).includes(key)) {
      errors.push(`${key} is generated and cannot be written`);
    } else if (!allowedSet.has(key)) {
      errors.push(`${key} is not writable on ${table}`);
    }
  }

  if (operation === "create") {
    for (const key of PORTFOLIO_REQUIRED_CREATE_KEYS[portfolioTable] ?? []) {
      const field = value[key];
      if (
        field === undefined ||
        field === null ||
        (typeof field === "string" && field.trim() === "")
      ) {
        errors.push(`${key} is required`);
      }
    }
  } else if (Object.keys(value).length === 0) {
    errors.push("Update payload cannot be empty");
  }

  for (const key of PORTFOLIO_URL_KEYS[portfolioTable] ?? []) {
    const field = value[key];
    if (field === undefined || field === null || field === "") continue;
    if (!isValidPublicUrl(field)) {
      errors.push(`${key} must be a valid http(s) URL or site path`);
    }
  }

  if (portfolioTable === "experience") {
    for (const key of ["start_date", "end_date"] as const) {
      if (
        value[key] !== undefined &&
        value[key] !== null &&
        !isExperienceDate(value[key])
      ) {
        errors.push(`${key} must be a valid YYYY-MM-DD date or null`);
      }
    }
    if (
      value.count_in_experience !== undefined &&
      typeof value.count_in_experience !== "boolean"
    ) {
      errors.push("count_in_experience must be a boolean");
    }
    if (value.count_in_experience === true && value.start_date === null) {
      errors.push("Counted experience requires a start_date");
    }
    if (
      isExperienceDate(value.start_date) &&
      isExperienceDate(value.end_date) &&
      value.end_date < value.start_date
    ) {
      errors.push("end_date must be on or after start_date");
    }
    const linkedInUrl = value.company_linkedin_url;
    if (
      linkedInUrl !== undefined &&
      linkedInUrl !== null &&
      linkedInUrl !== "" &&
      !isValidLinkedInProfileUrl(linkedInUrl)
    ) {
      errors.push(
        "company_linkedin_url must be a valid LinkedIn company or profile URL",
      );
    }
  }

  if (portfolioTable === "contact" && value.socials !== undefined) {
    if (!isSocialLinkArray(value.socials)) {
      errors.push(
        "socials must contain label, href, and icon_key for each link",
      );
    } else {
      value.socials.forEach((social, index) => {
        if (!isValidPublicUrl(social.href)) {
          errors.push(
            `socials[${index}].href must be a valid http(s) URL or site path`,
          );
        }
      });
    }
  }

  if (
    portfolioTable === "hero" &&
    typeof value.github_username === "string" &&
    value.github_username.trim() !== ""
  ) {
    if (
      typeof value.github_username !== "string" ||
      !/^[a-zA-Z0-9-]{1,39}$/.test(value.github_username.trim())
    ) {
      errors.push("github_username must be a valid GitHub username");
    }
  }

  if (
    portfolioTable === "work" &&
    typeof value.slug === "string" &&
    value.slug.trim() !== ""
  ) {
    if (
      typeof value.slug !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)
    ) {
      errors.push("slug must use lowercase letters, numbers, and hyphens");
    }
  }

  if (
    portfolioTable === "work" &&
    value.case_study !== undefined &&
    value.case_study !== null &&
    !isWorkCaseStudyDraft(value.case_study)
  ) {
    errors.push(
      "case_study must use the expected project case-study fields and decision shape",
    );
  }

  if (
    portfolioTable === "work" &&
    value.case_study_published !== undefined &&
    typeof value.case_study_published !== "boolean"
  ) {
    errors.push("case_study_published must be a boolean");
  }

  if (
    portfolioTable === "work" &&
    operation === "create" &&
    value.case_study_published === true &&
    !isWorkCaseStudy(value.case_study)
  ) {
    errors.push("a complete case_study is required before publication");
  }

  if (
    portfolioTable === "contact" &&
    typeof value.email === "string" &&
    value.email.trim() !== ""
  ) {
    if (
      typeof value.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email.trim())
    ) {
      errors.push("email must be a valid email address");
    }
  }

  for (const key of ["sort_order"] as const) {
    if (value[key] === undefined) continue;
    if (
      typeof value[key] !== "number" ||
      !Number.isInteger(value[key]) ||
      value[key] < 0
    ) {
      errors.push(`${key} must be a non-negative integer`);
    }
  }

  return errors;
}

export function isPersonalInfoArray(
  value: unknown,
): value is PortfolioPersonalInfo[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) &&
        typeof item.label === "string" &&
        typeof item.value === "string",
    )
  );
}

export function readPersonalInfo(value: unknown): PortfolioPersonalInfo[] {
  return isPersonalInfoArray(value) ? value : [];
}

export function isPrincipleArray(
  value: unknown,
): value is PortfolioPrinciple[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) &&
        typeof item.title === "string" &&
        typeof item.copy === "string",
    )
  );
}

export function readPrinciples(value: unknown): PortfolioPrinciple[] {
  return isPrincipleArray(value) ? value : [];
}

export function isSocialLinkArray(
  value: unknown,
): value is PortfolioSocialLink[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) &&
        typeof item.label === "string" &&
        typeof item.href === "string" &&
        typeof item.icon_key === "string",
    )
  );
}

export function readSocialLinks(value: unknown): PortfolioSocialLink[] {
  return isSocialLinkArray(value) ? value : [];
}

export function isWorkCaseStudy(
  value: unknown,
): value is PortfolioWorkCaseStudy {
  const textFields = [
    "problem",
    "solution",
    "architecture",
    "security",
    "tradeoffs",
    "outcome",
    "next_improvement",
  ] as const;

  return (
    isWorkCaseStudyDraft(value) &&
    textFields.every(
      (field) =>
        typeof value[field] === "string" && value[field].trim().length > 0,
    ) &&
    Array.isArray(value.decisions) &&
    value.decisions.length >= 2 &&
    value.decisions.every(
      (decision) =>
        isRecord(decision) &&
        typeof decision.title === "string" &&
        decision.title.trim().length > 0 &&
        typeof decision.detail === "string" &&
        decision.detail.trim().length > 0,
    )
  );
}

export function isWorkCaseStudyDraft(
  value: unknown,
): value is PortfolioWorkCaseStudy {
  if (!isRecord(value)) return false;

  const textFields = [
    "problem",
    "solution",
    "architecture",
    "security",
    "tradeoffs",
    "outcome",
    "next_improvement",
  ] as const;

  return (
    textFields.every((field) => typeof value[field] === "string") &&
    Array.isArray(value.decisions) &&
    value.decisions.every(
      (decision) =>
        isRecord(decision) &&
        typeof decision.title === "string" &&
        typeof decision.detail === "string",
    )
  );
}

export function readWorkCaseStudy(
  value: unknown,
): PortfolioWorkCaseStudy | null {
  return isWorkCaseStudy(value) ? value : null;
}

export function isSkillProficiency(value: string): value is SkillProficiency {
  return (
    value === "core" ||
    value === "strong" ||
    value === "working" ||
    value === "exploring"
  );
}

export function isPortfolioSectionKey(
  value: string,
): value is PortfolioSectionKey {
  return (PORTFOLIO_SECTION_KEYS as readonly string[]).includes(value);
}
