import {
  readWorkspace,
  readSkillCategories,
  type ContentTable,
} from "./content-data";
import {
  type PortfolioBlogPostRecord,
  type PortfolioSectionKey,
} from "@jayantgoyal/portfolio-contracts";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  About,
  Certificate,
  Contact,
  Education,
  Experience,
  Hero,
  NavItem,
  WorkItem,
  SectionContent,
  SkillCategoryWithSkills,
} from "@/lib/types";
import { castPortfolioRecord } from "@/lib/portfolio-admin-data";

type AdminSupabaseClient = Awaited<
  ReturnType<typeof createSupabaseServerClient>
>;

type PortfolioWorkspaceEditorialMap = Partial<
  Record<PortfolioSectionKey, PortfolioWorkspaceEditorial>
>;

/** Reuses the same presentation map for every owning workspace. */
function editorialContexts(
  rows: Record<string, Record<string, unknown>[]>,
  keys: readonly PortfolioSectionKey[],
): PortfolioWorkspaceEditorialMap {
  return Object.fromEntries(
    keys.map((key) => [
      key,
      {
        sectionContent:
          rows.sections?.find((row) => row.section_key === key) ?? null,
        navigation:
          rows.navigation?.find((row) => row.section_id === key) ?? null,
      },
    ]),
  ) as unknown as PortfolioWorkspaceEditorialMap;
}

function requireEditorialContext(
  editorialBySection: PortfolioWorkspaceEditorialMap,
  sectionKey: PortfolioSectionKey,
): PortfolioWorkspaceEditorial {
  const editorial = editorialBySection[sectionKey];
  if (!editorial) {
    throw new Error(`Unable to load ${sectionKey} presentation context`);
  }
  return editorial;
}

interface PortfolioWorkspaceEditorial {
  sectionContent: SectionContent | null;
  navigation: NavItem | null;
}

export interface HomeWorkspaceData {
  hero: Hero | null;
  editorial: PortfolioWorkspaceEditorial;
  editorialBySection: PortfolioWorkspaceEditorialMap;
}

export interface AboutWorkspaceData {
  about: About | null;
  education: Education[];
  editorial: PortfolioWorkspaceEditorial;
  editorialBySection: PortfolioWorkspaceEditorialMap;
}

export interface SkillsWorkspaceData {
  categories: SkillCategoryWithSkills[];
  editorial: PortfolioWorkspaceEditorial;
}

export interface ExperienceWorkspaceData {
  experience: Experience[];
  certificates: Certificate[];
  editorial: PortfolioWorkspaceEditorial;
  editorialBySection: PortfolioWorkspaceEditorialMap;
}

export interface GithubActivityWorkspaceData {
  hero: Pick<Hero, "id" | "github_username"> | null;
  editorial: PortfolioWorkspaceEditorial;
}

export interface AnalyticsWorkspaceData {
  editorial: PortfolioWorkspaceEditorial;
}

export interface WorkWorkspaceData {
  work: WorkItem[];
  editorial: PortfolioWorkspaceEditorial;
}

export interface BlogWorkspaceData {
  posts: PortfolioBlogPostRecord[];
  editorial: PortfolioWorkspaceEditorial;
  editorialBySection: PortfolioWorkspaceEditorialMap;
}

export interface ContactWorkspaceData {
  contact: Contact | null;
  editorial: PortfolioWorkspaceEditorial;
}

async function workspace(
  supabase: AdminSupabaseClient,
  names: ContentTable[],
  keys: PortfolioSectionKey[],
) {
  const rows = await readWorkspace(supabase, names, keys);
  return { rows, editorialBySection: editorialContexts(rows, keys) };
}
export async function loadHomeWorkspace(
  supabase: AdminSupabaseClient,
): Promise<HomeWorkspaceData> {
  const { rows, editorialBySection } = await workspace(
    supabase,
    ["hero"],
    ["home", "hero", "resume", "engineering"],
  );
  return {
    hero: castPortfolioRecord(rows.hero?.[0] ?? null),
    editorial: requireEditorialContext(editorialBySection, "hero"),
    editorialBySection,
  };
}
export async function loadAboutWorkspace(
  supabase: AdminSupabaseClient,
): Promise<AboutWorkspaceData> {
  const { rows, editorialBySection } = await workspace(
    supabase,
    ["about", "education"],
    ["about", "education"],
  );
  return {
    about: castPortfolioRecord(rows.about?.[0] ?? null),
    education: castPortfolioRecord(rows.education ?? []),
    editorial: requireEditorialContext(editorialBySection, "about"),
    editorialBySection,
  };
}
export async function loadSkillsWorkspace(
  supabase: AdminSupabaseClient,
): Promise<SkillsWorkspaceData> {
  const [categories, { editorialBySection }] = await Promise.all([
    readSkillCategories(supabase),
    workspace(supabase, [], ["skills"]),
  ]);
  return {
    categories: castPortfolioRecord(categories),
    editorial: requireEditorialContext(editorialBySection, "skills"),
  };
}
export async function loadExperienceWorkspace(
  supabase: AdminSupabaseClient,
): Promise<ExperienceWorkspaceData> {
  const { rows, editorialBySection } = await workspace(
    supabase,
    ["experience", "certificates"],
    ["experience", "credentials"],
  );
  return {
    experience: castPortfolioRecord(rows.experience ?? []),
    certificates: castPortfolioRecord(rows.certificates ?? []),
    editorial: requireEditorialContext(editorialBySection, "experience"),
    editorialBySection,
  };
}
export async function loadGithubActivityWorkspace(
  supabase: AdminSupabaseClient,
): Promise<GithubActivityWorkspaceData> {
  const { rows, editorialBySection } = await workspace(
    supabase,
    ["hero"],
    ["github_activity"],
  );
  const hero = rows.hero?.[0];
  return {
    hero: hero
      ? { id: String(hero.id), github_username: hero.github_username as string }
      : null,
    editorial: requireEditorialContext(editorialBySection, "github_activity"),
  };
}
export async function loadAnalyticsWorkspace(
  supabase: AdminSupabaseClient,
): Promise<AnalyticsWorkspaceData> {
  const { editorialBySection } = await workspace(supabase, [], ["analytics"]);
  return {
    editorial: requireEditorialContext(editorialBySection, "analytics"),
  };
}
export async function loadWorkWorkspace(
  supabase: AdminSupabaseClient,
): Promise<WorkWorkspaceData> {
  const { rows, editorialBySection } = await workspace(
    supabase,
    ["work"],
    ["work"],
  );
  return {
    work: castPortfolioRecord(rows.work ?? []),
    editorial: requireEditorialContext(editorialBySection, "work"),
  };
}
export async function loadBlogWorkspace(
  supabase: AdminSupabaseClient,
): Promise<BlogWorkspaceData> {
  const { rows, editorialBySection } = await workspace(
    supabase,
    ["blog_posts"],
    ["blog", "article"],
  );
  return {
    posts: castPortfolioRecord(rows.blog_posts ?? []),
    editorial: requireEditorialContext(editorialBySection, "blog"),
    editorialBySection,
  };
}
export async function loadContactWorkspace(
  supabase: AdminSupabaseClient,
): Promise<ContactWorkspaceData> {
  const { rows, editorialBySection } = await workspace(
    supabase,
    ["contact"],
    ["contact"],
  );
  return {
    contact: castPortfolioRecord(rows.contact?.[0] ?? null),
    editorial: requireEditorialContext(editorialBySection, "contact"),
  };
}
