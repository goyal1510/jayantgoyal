export const BLOG_FOCUS_FIELDS = [
  "title",
  "slug",
  "excerpt",
  "content",
  "cover_image",
  "published_at",
] as const;

/** Canonical article links stay inside Admin; optional editor focus is allowlisted. */
export function blogPostHref(id: string, edit = false, field?: string) {
  const path = `/portfolio/blog/${encodeURIComponent(id)}${edit ? "/edit" : ""}`;
  return edit && BLOG_FOCUS_FIELDS.some((value) => value === field)
    ? `${path}?field=${encodeURIComponent(field!)}`
    : path;
}

export interface BlogPermissions {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}
