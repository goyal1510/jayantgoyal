import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SectionEditorialPanel } from "@/components/portfolio/section-editorial-panel";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { loadSkillsWorkspace } from "@/lib/portfolio-workspace";
import { SkillsManager } from "./skills-manager";

export const metadata: Metadata = { title: "Skills" };

export default async function SkillsPage() {
  const supabase = await createSupabaseServerClient();

  const { categories, editorial } = await loadSkillsWorkspace(supabase);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <CompactPageHeader title="Skills" />
      <SectionEditorialPanel sectionKey="skills" {...editorial} />
      <SkillsManager initialData={categories} />
    </div>
  );
}
