import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { loadBlogPost } from "@/lib/blog-access";
import { blogPostHref } from "@/lib/blog-routes";
import { BlogEditor } from "@/components/blog/blog-editor";
export const metadata: Metadata = { title: "Edit Post" };
export default async function EditBlogPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ field?: string | string[] }>;
}) {
  const { id } = await params;
  const { post, permissions } = await loadBlogPost(id);
  if (!permissions.canUpdate) redirect(blogPostHref(post.id));
  const { field } = await searchParams;
  return (
    <BlogEditor
      key={post.id}
      post={post}
      focusField={typeof field === "string" ? field : undefined}
    />
  );
}
