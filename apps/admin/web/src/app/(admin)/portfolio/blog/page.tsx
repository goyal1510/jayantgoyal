import { redirect } from "next/navigation";
import { readBlogAccess } from "@/lib/blog-access";
import { blogPostHref } from "@/lib/blog-routes";
import type { Metadata } from "next";
import { SectionEditorialPanel } from "@/components/portfolio/section-editorial-panel";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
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
  if (editingId) redirect(blogPostHref(editingId, true, focusField));
  const { client: supabase, permissions } = await readBlogAccess();
  const { posts, editorial, editorialBySection } =
    await loadBlogWorkspace(supabase);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <CompactPageHeader title="Blog" />
      <SectionEditorialPanel
        sectionKey="blog"
        title="Blog Presentation"
        description="Home blog block and index framing. The article-card action is the named label below, not a second phrase in Primary action."
        {...editorial}
        readOnly={!permissions.canUpdate}
      />
      <SectionEditorialPanel
        sectionKey="article"
        title="Blog Article Presentation"
        description="Shape the public blog index without splitting its copy into a detached settings screen."
        {...editorialBySection.article!}
        readOnly={!permissions.canUpdate}
      />
      <BlogList initialData={posts ?? []} permissions={permissions} />
    </div>
  );
}
