import { describe, expect, it } from "vitest";
import type { PortfolioWorkPublicRow } from "@jayantgoyal/portfolio-contracts";
import { mapAbout, mapProfile, mapWork } from "./editorial-mappers";

describe("editorial content ownership", () => {
  it("does not prepend the headline to a distinct introduction", () => {
    const profile = mapProfile(
      {
        headline: "Full-Stack Software Engineer",
        role: "Full-Stack Software Engineer",
        blurb: "I build dependable applications.",
        tagline: "Full-time roles",
        current_title: "Product Engineer",
        availability: "Let’s build something meaningful",
        resume_url: "/api/resume",
        github_username: "example",
        seo_description: "Selected work.",
      },
      { email: "hello@example.com", phone: "", location: "India", socials: [] },
    );
    expect(profile.introduction).toBe("I build dependable applications.");
  });

  it("replaces obsolete manual experience with one computed fact", () => {
    const about = mapAbout(
      {
        headline: "About",
        objective: "Perspective",
        summary: "Principles",
        story: [],
        principles: [],
        personal: [
          { label: " Experience ", value: "Since Mar 2025" },
          { label: "Location", value: "India" },
        ],
      },
      19,
    );
    expect(about.facts).toEqual([
      { label: "Experience", value: "1 year 7 months" },
      { label: "Location", value: "India" },
    ]);
  });

  it("lets an editor replace a bundled project image without code changes", () => {
    const work: PortfolioWorkPublicRow = {
      name: "Studio",
      slug: "studio",
      eyebrow: "Personal project",
      short_description: "Tools",
      impact: "A usable catalog",
      contribution: "Built the suite",
      year_label: "2025",
      image_url: "https://example.com/new-studio.png",
      image_alt: "Updated catalog",
      case_study: null,
      case_study_published: false,
      tags: [],
      github_link: null,
      live_link: null,
    };
    expect(mapWork(work, 0).images).toEqual([work.image_url]);
    expect(
      mapWork(
        { ...work, image_url: "/images/studio-home-light-desktop.png" },
        0,
      ).images,
    ).toEqual([
      "/images/studio-home-light-desktop.png",
      "/images/studio-products-light-desktop.png",
    ]);
  });
});
