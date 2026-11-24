import type { BlogPost } from "@/lib/types";
export type BlogFormData = Omit<BlogPost, "id" | "created_at" | "updated_at">;

export const emptyBlogForm: BlogFormData = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_image: "",
  tags: [],
  is_published: false,
  published_at: "",
  is_visible: true,
};

export function postFormData(item: BlogPost): BlogFormData {
  return {
    title: item.title,
    slug: item.slug,
    excerpt: item.excerpt ?? "",
    content: item.content,
    cover_image: item.cover_image ?? "",
    tags: item.tags ?? [],
    is_published: item.is_published,
    published_at: item.published_at ?? "",
    is_visible: item.is_visible,
  };
}
