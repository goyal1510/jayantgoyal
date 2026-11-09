import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SectionEditorialPanel } from "@/components/portfolio/section-editorial-panel";
import { PortfolioWorkspaceHeader } from "@/components/portfolio/portfolio-workspace-header";
import { loadBlogWorkspace } from "@/lib/portfolio-workspace";
import { BlogList } from "../../blog/blog-list";

export const metadata: Metadata = { title: "Blog" };

export default async function BlogWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{
    edit?: string | string[];
    field?: string | string[];
  }>;
}) {
  const { edit, field } = await searchParams;
  const editingId = typeof edit === "string" ? edit : undefined;
  const focusField = typeof field === "string" ? field : undefined;
  const supabase = await createSupabaseServerClient();
  const { posts, editorial, editorialBySection } =
    await loadBlogWorkspace(supabase);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PortfolioWorkspaceHeader workspace="blog" />
      <SectionEditorialPanel
        sectionKey="blog"
        title="Blog presentation"
        description="Home blog block and index framing. The article-card action is the named label below, not a second phrase in Primary action."
        {...editorial}
      />
      <SectionEditorialPanel
        sectionKey="article"
        title="Blog article presentation"
        description="Shape the public blog index without splitting its copy into a detached settings screen."
        {...editorialBySection.article!}
      />
      <BlogList
        key={`${editingId ?? ""}:${focusField ?? ""}`}
        initialData={posts ?? []}
        editingId={editingId}
        focusField={focusField}
      />
    </div>
  );
}
