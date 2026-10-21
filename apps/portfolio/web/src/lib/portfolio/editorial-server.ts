import { cache } from "react";
import { unstable_cache } from "next/cache";

import {
  formatExperiencePeriod,
  readPrinciples,
  readStringArray,
  PORTFOLIO_SELECT_COLUMNS,
  type PortfolioAboutPublicRow,
  type PortfolioCertificatePublicRow,
  type PortfolioContactPublicRow,
  type PortfolioEducationPublicRow,
  type PortfolioExperiencePublicRow,
  type PortfolioHeroPublicRow,
  type PortfolioNavigationPublicRow,
  type PortfolioWorkPublicRow,
  type PortfolioSectionContentPublicRow,
  type PortfolioSkillCategoryPublicRow,
  type PortfolioSkillPublicRow,
} from "@jayantgoyal/portfolio-contracts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { PortfolioEditorialData } from "./editorial-data";
import {
  mapAbout,
  mapCredential,
  mapProfile,
  mapNavigation,
  mapSectionContent,
  mapWork,
  mapProficiency,
} from "./editorial-mappers";

type HeroRow = PortfolioHeroPublicRow;
type AboutRow = PortfolioAboutPublicRow;
type EducationRow = PortfolioEducationPublicRow;
type ExperienceRow = PortfolioExperiencePublicRow;
type SkillCategoryRow = PortfolioSkillCategoryPublicRow;
type SkillRow = PortfolioSkillPublicRow;
type WorkRow = PortfolioWorkPublicRow;
type CertificateRow = PortfolioCertificatePublicRow;
type ContactRow = PortfolioContactPublicRow;
type NavigationRow = PortfolioNavigationPublicRow;
type SectionContentRow = PortfolioSectionContentPublicRow;

function castData<T>(value: unknown): T {
  return value as T;
}

function throwQueryErrors(
  results: Array<{ error: { message: string } | null }>,
): void {
  const messages = results.flatMap((result) =>
    result.error ? [result.error.message] : [],
  );
  if (messages.length > 0) throw new Error(messages.join("; "));
}

const loadEditorialPortfolioData =
  async (): Promise<PortfolioEditorialData> => {
    const supabase = await createSupabaseServerClient();
    const [
      heroResult,
      aboutResult,
      educationResult,
      experienceResult,
      experienceTotalResult,
      categoriesResult,
      skillsResult,
      workResult,
      certificatesResult,
      contactResult,
      navigationResult,
      sectionContentResult,
    ] = await Promise.all([
      supabase
        .schema("portfolio")
        .from("hero")
        .select(PORTFOLIO_SELECT_COLUMNS.hero)
        .maybeSingle(),
      supabase
        .schema("portfolio")
        .from("about")
        .select(PORTFOLIO_SELECT_COLUMNS.about)
        .maybeSingle(),
      supabase
        .schema("portfolio")
        .from("education")
        .select(PORTFOLIO_SELECT_COLUMNS.education)
        .eq("is_visible", true)
        .order("sort_order"),
      supabase
        .schema("portfolio")
        .from("experience")
        .select(PORTFOLIO_SELECT_COLUMNS.experience)
        .eq("is_visible", true)
        .order("sort_order"),
      supabase.schema("portfolio").rpc("experience_total").single(),
      supabase
        .schema("portfolio")
        .from("skill_categories")
        .select(PORTFOLIO_SELECT_COLUMNS.skill_categories)
        .eq("is_visible", true)
        .order("sort_order"),
      supabase
        .schema("portfolio")
        .from("skills")
        .select(PORTFOLIO_SELECT_COLUMNS.skills)
        .eq("is_visible", true)
        .order("sort_order"),
      supabase
        .schema("portfolio")
        .from("work")
        .select(PORTFOLIO_SELECT_COLUMNS.work)
        .eq("is_visible", true)
        .order("sort_order"),
      supabase
        .schema("portfolio")
        .from("certificates")
        .select(PORTFOLIO_SELECT_COLUMNS.certificates)
        .eq("is_visible", true)
        .order("sort_order"),
      supabase
        .schema("portfolio")
        .from("contact")
        .select(PORTFOLIO_SELECT_COLUMNS.contact)
        .maybeSingle(),
      supabase
        .schema("portfolio")
        .from("nav_items")
        .select(PORTFOLIO_SELECT_COLUMNS.nav_items)
        .eq("is_visible", true)
        .order("sort_order"),
      supabase
        .schema("portfolio")
        .from("section_content")
        .select(PORTFOLIO_SELECT_COLUMNS.section_content),
    ]);

    throwQueryErrors([
      heroResult,
      aboutResult,
      educationResult,
      experienceResult,
      experienceTotalResult,
      categoriesResult,
      skillsResult,
      workResult,
      certificatesResult,
      contactResult,
      navigationResult,
      sectionContentResult,
    ]);

    if (!heroResult.data || !aboutResult.data || !contactResult.data) {
      throw new Error("Core Portfolio CMS records are missing");
    }

    const hero = castData<HeroRow>(heroResult.data);
    const about = castData<AboutRow>(aboutResult.data);
    const contact = castData<ContactRow>(contactResult.data);
    const categories = castData<SkillCategoryRow[]>(
      categoriesResult.data ?? [],
    );
    const skills = castData<SkillRow[]>(skillsResult.data ?? []);

    return {
      profile: mapProfile(hero, contact),
      about: mapAbout(
        about,
        castData<{ total_months: number }>(experienceTotalResult.data)
          .total_months,
      ),
      navigation: mapNavigation(
        castData<NavigationRow[]>(navigationResult.data ?? []),
      ),
      sectionContent: mapSectionContent(
        castData<SectionContentRow[]>(sectionContentResult.data ?? []),
      ),
      education: castData<EducationRow[]>(educationResult.data ?? []).map(
        (row) => ({
          school: row.school,
          degree: row.degree,
          period: row.period,
          location: row.location ?? "",
          detail: row.detail ?? "",
        }),
      ),
      experience: castData<ExperienceRow[]>(experienceResult.data ?? []).map(
        (row) => ({
          company: row.company,
          companyUrl: row.company_url,
          companyLinkedInUrl: row.company_linkedin_url,
          role: row.role,
          period: formatExperiencePeriod(row),
          location: row.location ?? "",
          summary: row.summary ?? "",
          outcomes: readStringArray(row.bullets),
        }),
      ),
      skillGroups: [...categories]
        .sort((left, right) => left.sort_order - right.sort_order)
        .map((category) => ({
          title: category.title,
          description: category.description,
          items: skills
            .filter((skill) => skill.category_id === category.id)
            .sort((left, right) => left.sort_order - right.sort_order)
            .map((skill) => ({
              name: skill.name,
              proficiency: mapProficiency(skill.proficiency),
              evidence: skill.evidence,
            })),
        })),
      work: castData<WorkRow[]>(workResult.data ?? []).map(mapWork),
      credentials: castData<CertificateRow[]>(
        certificatesResult.data ?? [],
      ).map(mapCredential),
      principles: readPrinciples(about.principles),
    };
  };

const getCachedEditorialPortfolioData = unstable_cache(
  loadEditorialPortfolioData,
  ["portfolio-editorial-data"],
  { revalidate: 60, tags: ["portfolio-content"] },
);

export const getEditorialPortfolioData = cache(getCachedEditorialPortfolioData);

const loadPortfolioShellData = async () => {
  const supabase = await createSupabaseServerClient();
  const [heroResult, contactResult, navigationResult, sectionContentResult] =
    await Promise.all([
      supabase
        .schema("portfolio")
        .from("hero")
        .select(PORTFOLIO_SELECT_COLUMNS.hero)
        .maybeSingle(),
      supabase
        .schema("portfolio")
        .from("contact")
        .select(PORTFOLIO_SELECT_COLUMNS.contact)
        .maybeSingle(),
      supabase
        .schema("portfolio")
        .from("nav_items")
        .select(PORTFOLIO_SELECT_COLUMNS.nav_items)
        .eq("is_visible", true)
        .order("sort_order"),
      supabase
        .schema("portfolio")
        .from("section_content")
        .select(PORTFOLIO_SELECT_COLUMNS.section_content),
    ]);

  throwQueryErrors([
    heroResult,
    contactResult,
    navigationResult,
    sectionContentResult,
  ]);

  if (!heroResult.data || !contactResult.data) {
    throw new Error("Portfolio shell CMS records are missing");
  }

  const profile = mapProfile(
    castData<HeroRow>(heroResult.data),
    castData<ContactRow>(contactResult.data),
  );

  return {
    brandLabel: profile.name,
    navigation: mapNavigation(
      castData<NavigationRow[]>(navigationResult.data ?? []),
    ),
    profile,
    sectionContent: mapSectionContent(
      castData<SectionContentRow[]>(sectionContentResult.data ?? []),
    ),
  };
};

const getCachedPortfolioShellData = unstable_cache(
  loadPortfolioShellData,
  ["portfolio-shell-data"],
  { revalidate: 60, tags: ["portfolio-content"] },
);

export const getPortfolioShellData = cache(getCachedPortfolioShellData);

const loadPortfolioContactEmail = async (): Promise<string> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .schema("portfolio")
    .from("contact")
    .select("email")
    .maybeSingle();

  if (error) throw new Error(error.message);
  const email = (data as { email?: string } | null)?.email;
  if (!email) throw new Error("Portfolio contact recipient is missing");
  return email;
};

const getCachedPortfolioContactEmail = unstable_cache(
  loadPortfolioContactEmail,
  ["portfolio-contact-email"],
  { revalidate: 60, tags: ["portfolio-content"] },
);

export const getPortfolioContactEmail = cache(getCachedPortfolioContactEmail);
