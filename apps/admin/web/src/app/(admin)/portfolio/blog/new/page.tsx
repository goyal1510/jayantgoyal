import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { readBlogAccess } from "@/lib/blog-access";
import { BlogEditor } from "@/components/blog/blog-editor";
export const metadata: Metadata = { title: "New Post" };
export default async function NewBlogPostPage() {
  const { permissions } = await readBlogAccess();
  if (!permissions.canCreate) redirect("/portfolio/blog");
  return <BlogEditor />;
}
