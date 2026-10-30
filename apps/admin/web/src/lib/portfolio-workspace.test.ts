import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/portfolio-admin-data", () => ({
  castPortfolioRecord: (value: unknown) => value,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));

import {
  loadGithubActivityWorkspace,
  loadAboutWorkspace,
  loadContactWorkspace,
  loadExperienceWorkspace,
  loadHomeWorkspace,
  loadSkillsWorkspace,
  loadWorkWorkspace,
  loadBlogWorkspace,
} from "./portfolio-workspace";

type Dataset = Record<string, unknown>;

function makeSupabaseMock({
  rows = {},
  errors = {},
}: { rows?: Dataset; errors?: Record<string, string> } = {}) {
  return { rows, errors };
}
vi.mock("./content-data", () => ({
  readWorkspace: async (
    client: ReturnType<typeof makeSupabaseMock>,
    names: string[],
  ) => {
    for (const name of [...names, "section_content", "nav_items"])
      if (client.errors[`portfolio.${name}`])
        throw new Error(client.errors[`portfolio.${name}`]);
    return {
      ...Object.fromEntries(
        names.map((name) => [name, client.rows[`portfolio.${name}`] ?? []]),
      ),
      sections: client.rows["portfolio.section_content"] ?? [],
      navigation: client.rows["portfolio.nav_items"] ?? [],
    };
  },
  readSkillCategories: async (client: ReturnType<typeof makeSupabaseMock>) => {
    const categories = (client.rows["portfolio.skill_categories"] ??
      []) as Record<string, unknown>[];
    const skills = (client.rows["portfolio.skills"] ?? []) as Record<
      string,
      unknown
    >[];
    return categories.map((c) => ({
      ...c,
      skills: skills
        .filter((s) => s.category_id === c.id)
        .sort((a, b) => Number(a.sort_order) - Number(b.sort_order)),
    }));
  },
}));

const editorialRows = [
  {
    section_key: "home",
    eyebrow: "Home",
    is_visible: true,
  },
  {
    section_key: "hero",
    eyebrow: "Home",
    is_visible: true,
  },
  {
    section_key: "resume",
    eyebrow: "Resume",
    is_visible: true,
  },
  {
    section_key: "about",
    eyebrow: "About",
    is_visible: true,
  },
  {
    section_key: "education",
    eyebrow: "Education",
    is_visible: true,
  },
  {
    section_key: "skills",
    eyebrow: "Skills",
    is_visible: true,
  },
  {
    section_key: "engineering",
    eyebrow: "Product ownership",
    is_visible: true,
  },
  {
    section_key: "work",
    eyebrow: "Work",
    is_visible: true,
  },
  {
    section_key: "blog",
    eyebrow: "Blog",
    is_visible: true,
  },
  {
    section_key: "article",
    eyebrow: "Article",
    is_visible: true,
  },
];

describe("Portfolio CMS workspace loaders", () => {
  it("loads Home from hero and resume presentation rows without fallback data", async () => {
    const supabase = makeSupabaseMock({
      rows: {
        "portfolio.hero": [
          { id: "hero-1", role: "Full-Stack Software Engineer" },
        ],
        "portfolio.section_content": editorialRows,
        "portfolio.nav_items": [],
      },
    });

    const result = await loadHomeWorkspace(supabase as never);

    expect(result.hero).toEqual({
      id: "hero-1",
      role: "Full-Stack Software Engineer",
    });
    expect(result.editorial.sectionContent?.section_key).toBe("hero");
    expect(result.editorialBySection.resume?.sectionContent?.section_key).toBe(
      "resume",
    );
    expect(result.editorialBySection.home?.sectionContent?.section_key).toBe(
      "home",
    );
    expect(
      result.editorialBySection.engineering?.sectionContent?.section_key,
    ).toBe("engineering");
  });

  it("joins About education rows and Skills rows from their canonical tables", async () => {
    const supabase = makeSupabaseMock({
      rows: {
        "portfolio.about": [{ id: "about-1", headline: "About" }],
        "portfolio.education": [{ id: "education-1", school: "University" }],
        "portfolio.skill_categories": [{ id: "category-1", title: "Frontend" }],
        "portfolio.skills": [
          { id: "skill-1", category_id: "category-1", name: "React" },
        ],
        "portfolio.section_content": editorialRows,
        "portfolio.nav_items": [],
      },
    });

    const about = await loadAboutWorkspace(supabase as never);
    const skills = await loadSkillsWorkspace(supabase as never);

    expect(about.education).toHaveLength(1);
    expect(
      about.editorialBySection.education?.sectionContent?.section_key,
    ).toBe("education");
    expect(skills.categories[0]?.skills).toEqual([
      { id: "skill-1", category_id: "category-1", name: "React" },
    ]);
  });

  it("loads Work and Blog from their owning presentation contexts", async () => {
    const supabase = makeSupabaseMock({
      rows: {
        "portfolio.work": [{ id: "project-1", name: "Signal" }],
        "portfolio.section_content": editorialRows,
        "portfolio.nav_items": [],
        "portfolio.blog_posts": [{ id: "post-1", slug: "hello" }],
      },
    });

    const work = await loadWorkWorkspace(supabase as never);
    const blog = await loadBlogWorkspace(supabase as never);

    expect(work.work).toEqual([{ id: "project-1", name: "Signal" }]);
    expect(work.editorial.sectionContent?.section_key).toBe("work");
    expect(blog.posts).toEqual([{ id: "post-1", slug: "hello" }]);
    expect(blog.editorialBySection.article?.sectionContent?.section_key).toBe(
      "article",
    );
  });

  it("loads Experience, GitHub, and Contact from their owning records", async () => {
    const supabase = makeSupabaseMock({
      rows: {
        "portfolio.experience": [{ id: "experience-1", company: "Studio" }],
        "portfolio.certificates": [{ id: "certificate-1", name: "AWS" }],
        "portfolio.hero": [{ id: "hero-1", github_username: "goyal1510" }],
        "portfolio.contact": [{ id: "contact-1", email: "hello@example.com" }],
        "portfolio.section_content": [
          ...editorialRows,
          {
            section_key: "experience",
            eyebrow: "Experience",
            is_visible: true,
          },
          {
            section_key: "credentials",
            eyebrow: "Credentials",
            is_visible: true,
          },
          {
            section_key: "github_activity",
            eyebrow: "GitHub",
            is_visible: true,
          },
          { section_key: "contact", eyebrow: "Contact", is_visible: true },
        ],
        "portfolio.nav_items": [],
      },
    });

    const experience = await loadExperienceWorkspace(supabase as never);
    const activity = await loadGithubActivityWorkspace(supabase as never);
    const contact = await loadContactWorkspace(supabase as never);

    expect(experience.experience).toEqual([
      { id: "experience-1", company: "Studio" },
    ]);
    expect(experience.certificates).toEqual([
      { id: "certificate-1", name: "AWS" },
    ]);
    expect(
      experience.editorialBySection.credentials?.sectionContent?.section_key,
    ).toBe("credentials");
    expect(activity.hero).toEqual({
      id: "hero-1",
      github_username: "goyal1510",
    });
    expect(activity.editorial.sectionContent?.section_key).toBe(
      "github_activity",
    );
    expect(contact.contact).toEqual({
      id: "contact-1",
      email: "hello@example.com",
    });
    expect(contact.editorial.sectionContent?.section_key).toBe("contact");
  });

  it("surfaces database read errors instead of silently falling back", async () => {
    const supabase = makeSupabaseMock({
      rows: {
        "portfolio.section_content": editorialRows,
        "portfolio.nav_items": [],
      },
      errors: { "portfolio.work": "Work unavailable" },
    });

    await expect(loadWorkWorkspace(supabase as never)).rejects.toThrow(
      "Work unavailable",
    );
  });
});
