import type { Metadata } from "next";
import { loadBlogPost } from "@/lib/blog-access";
import { BlogDetail } from "@/components/blog/blog-detail";
export const metadata: Metadata = { title: "Blog Post" };
export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { post, permissions } = await loadBlogPost(id);
  return <BlogDetail post={post} canEdit={permissions.canUpdate} />;
}
