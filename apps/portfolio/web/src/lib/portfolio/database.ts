import "server-only";
import { readExperienceTotal } from "./experience-data";
import { asc, eq, sql } from "drizzle-orm";
import {
  jsonRows,
  selectedColumns,
  type DatabaseTransaction,
} from "@jayantgoyal/database";
import { withPublicDatabase } from "@jayantgoyal/web-auth/database";
import { PORTFOLIO_SELECT_COLUMNS } from "@jayantgoyal/portfolio-contracts";
import {
  portfolioHero as hero,
  portfolioAbout as about,
  portfolioContact as contact,
  portfolioEducation as education,
  portfolioExperience as experience,
  portfolioSkillCategories as categories,
  portfolioSkills as skills,
  portfolioWork as work,
  portfolioCertificates as certificates,
  portfolioNavItems as navigation,
  portfolioSectionContent as sections,
} from "@jayantgoyal/database/schema";

function shellQueries(tx: DatabaseTransaction) {
  return {
    heroResult: jsonRows(
      tx
        .select(selectedColumns(hero, PORTFOLIO_SELECT_COLUMNS.hero))
        .from(hero)
        .limit(2),
    ),
    contactResult: jsonRows(
      tx
        .select(selectedColumns(contact, PORTFOLIO_SELECT_COLUMNS.contact))
        .from(contact)
        .limit(2),
    ),
    navigationResult: jsonRows(
      tx
        .select(selectedColumns(navigation, PORTFOLIO_SELECT_COLUMNS.nav_items))
        .from(navigation)
        .where(eq(navigation.is_visible, true))
        .orderBy(asc(navigation.sort_order)),
    ),
    sectionContentResult: jsonRows(
      tx
        .select(
          selectedColumns(sections, PORTFOLIO_SELECT_COLUMNS.section_content),
        )
        .from(sections),
    ),
  };
}
function result(data: unknown) {
  return { data, error: null };
}
function single(data: unknown[]) {
  if (data.length > 1) throw new Error("Expected a single CMS record.");
  return result(data[0] ?? null);
}

/** Public content uses anon RLS and a single statement, preserving explicit fields. */
function readPortfolioContent(shellOnly = false) {
  return withPublicDatabase(async (tx) => {
    const queries = {
      ...shellQueries(tx),
      ...(!shellOnly
        ? {
            aboutResult: jsonRows(
              tx
                .select(selectedColumns(about, PORTFOLIO_SELECT_COLUMNS.about))
                .from(about)
                .limit(2),
            ),
            educationResult: jsonRows(
              tx
                .select(
                  selectedColumns(
                    education,
                    PORTFOLIO_SELECT_COLUMNS.education,
                  ),
                )
                .from(education)
                .where(eq(education.is_visible, true))
                .orderBy(asc(education.sort_order)),
            ),
            experienceResult: jsonRows(
              tx
                .select(
                  selectedColumns(
                    experience,
                    PORTFOLIO_SELECT_COLUMNS.experience,
                  ),
                )
                .from(experience)
                .where(eq(experience.is_visible, true))
                .orderBy(asc(experience.sort_order)),
            ),
            categoriesResult: jsonRows(
              tx
                .select(
                  selectedColumns(
                    categories,
                    PORTFOLIO_SELECT_COLUMNS.skill_categories,
                  ),
                )
                .from(categories)
                .where(eq(categories.is_visible, true))
                .orderBy(asc(categories.sort_order)),
            ),
            skillsResult: jsonRows(
              tx
                .select(
                  selectedColumns(skills, PORTFOLIO_SELECT_COLUMNS.skills),
                )
                .from(skills)
                .where(eq(skills.is_visible, true))
                .orderBy(asc(skills.sort_order)),
            ),
            workResult: jsonRows(
              tx
                .select(selectedColumns(work, PORTFOLIO_SELECT_COLUMNS.work))
                .from(work)
                .where(eq(work.is_visible, true))
                .orderBy(asc(work.sort_order)),
            ),
            certificatesResult: jsonRows(
              tx
                .select(
                  selectedColumns(
                    certificates,
                    PORTFOLIO_SELECT_COLUMNS.certificates,
                  ),
                )
                .from(certificates)
                .where(eq(certificates.is_visible, true))
                .orderBy(asc(certificates.sort_order)),
            ),
          }
        : {}),
    };
    const [row] = await tx.select(queries).from(sql`(select 1) as root`);
    if (!row) throw new Error("Unable to load portfolio.");
    return Object.fromEntries(
      Object.entries(row).map(([key, data]) => [
        key,
        ["heroResult", "aboutResult", "contactResult"].includes(key)
          ? single(data as unknown[])
          : result(data),
      ]),
    ) as Record<
      | "heroResult"
      | "aboutResult"
      | "educationResult"
      | "experienceResult"
      | "experienceTotalResult"
      | "categoriesResult"
      | "skillsResult"
      | "workResult"
      | "certificatesResult"
      | "contactResult"
      | "navigationResult"
      | "sectionContentResult",
      { data: unknown; error: null }
    >;
  });
}

export function readPublicContactEmail() {
  return withPublicDatabase(async (tx) => {
    const rows = await tx
      .select({ email: contact.email })
      .from(contact)
      .limit(2);
    if (rows.length !== 1 || !rows[0]?.email)
      throw new Error("Portfolio contact recipient is missing");
    return rows[0].email;
  });
}

/** Public rows retain anon RLS; only the aggregate uses the restricted server role. */
export async function readPublicPortfolio(shellOnly = false) {
  const [content, experience] = await Promise.all([
    readPortfolioContent(shellOnly),
    shellOnly ? null : readExperienceTotal(),
  ]);
  if (experience) content.experienceTotalResult = result(experience);
  return content;
}
