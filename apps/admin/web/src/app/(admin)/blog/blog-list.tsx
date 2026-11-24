"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@jayantgoyal/web-ui/sonner";
import {
  ExternalLink,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  getBlogPublicationState,
  isPublicBlogPost,
} from "@jayantgoyal/portfolio-contracts";
import { updateBlogData, deleteBlogData } from "@/lib/blog-api";
import { Button } from "@jayantgoyal/web-ui/button";
import { ConfirmationDialog } from "@jayantgoyal/web-ui/confirmation-dialog";
import { IconAction } from "@jayantgoyal/web-ui/icon-action";
import { StatusBadge } from "@jayantgoyal/web-ui/status-badge";
import { applicationOrigin, applicationUrl } from "@jayantgoyal/web-urls";
import type { BlogPost } from "@/lib/types";
import { blogPostHref, type BlogPermissions } from "@/lib/blog-routes";

interface BlogListProps {
  initialData: BlogPost[];
  permissions: BlogPermissions;
}

const PORTFOLIO_ORIGIN = applicationOrigin(
  "portfolio",
  process.env.NEXT_PUBLIC_PORTFOLIO_URL,
);

export function BlogList({ initialData, permissions }: BlogListProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialData);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BlogPost | null>(null);

  useEffect(() => {
    setItems(initialData);
  }, [initialData]);

  const handleDelete = async (id: string) => {
    if (!permissions.canDelete) return;
    setDeleting(id);
    try {
      const result = await deleteBlogData("blog_posts", id);
      if (result.error) throw new Error(result.error);
      toast.success("Blog post deleted");
      setItems(items.filter((i) => i.id !== id));
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete blog post",
      );
    } finally {
      setDeleting(null);
    }
  };

  const toggleVisibility = async (item: BlogPost) => {
    if (!permissions.canUpdate) return;
    try {
      const result = await updateBlogData("blog_posts", item.id, {
        is_visible: !item.is_visible,
      });
      if (result.error) throw new Error(result.error);
      setItems(
        items.map((i) =>
          i.id === item.id ? { ...i, is_visible: !i.is_visible } : i,
        ),
      );
      toast.success(item.is_visible ? "Hidden" : "Visible");
    } catch {
      toast.error("Failed to update visibility");
    }
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Posts</h2>
        {permissions.canCreate && (
          <Button asChild size="sm">
            <Link href="/portfolio/blog/new" aria-label="Add post">
              <Plus className="size-4" />
              <span className="sr-only sm:not-sr-only">Add post</span>
            </Link>
          </Button>
        )}
      </div>

      <div className="rounded-lg border">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No blog posts yet.
          </p>
        ) : (
          items.map((item, i) => (
            <div
              key={item.id}
              className={`flex items-center gap-4 px-4 py-3 ${i !== items.length - 1 ? "border-b" : ""}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Link
                    href={blogPostHref(item.id)}
                    className="truncate font-medium hover:underline"
                  >
                    {item.title}
                  </Link>
                  {(() => {
                    const state = getBlogPublicationState(item);
                    return (
                      <StatusBadge
                        status={state}
                        className="shrink-0 text-xs"
                      />
                    );
                  })()}
                </div>
                {item.excerpt && (
                  <p className="text-sm text-muted-foreground truncate mt-0.5">
                    {item.excerpt}
                  </p>
                )}
              </div>
              {item.published_at && (
                <time className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {new Date(item.published_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </time>
              )}
              {isPublicBlogPost(item) ? (
                <a
                  href={applicationUrl(
                    "portfolio",
                    `/blog/${item.slug}`,
                    PORTFOLIO_ORIGIN,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  View <ExternalLink className="size-3" />
                </a>
              ) : null}
              <div className="flex shrink-0 items-center gap-1">
                {permissions.canUpdate && (
                  <>
                    <IconAction
                      icon={item.is_visible ? Eye : EyeOff}
                      label={item.is_visible ? "Hide article" : "Show article"}
                      variant="ghost"
                      onClick={() => toggleVisibility(item)}
                    />
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      title="Edit article"
                    >
                      <Link
                        href={blogPostHref(item.id, true)}
                        aria-label="Edit article"
                      >
                        <Pencil className="size-4" />
                      </Link>
                    </Button>
                  </>
                )}
                {permissions.canDelete && (
                  <IconAction
                    icon={deleting === item.id ? Loader2 : Trash2}
                    iconClassName={
                      deleting === item.id ? "size-4 animate-spin" : undefined
                    }
                    label="Delete article"
                    variant="ghost"
                    onClick={() => setPendingDelete(item)}
                    disabled={deleting === item.id}
                  />
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmationDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete Article?"
        description="This permanently removes the article from the CMS and the public Portfolio."
        confirmLabel="Delete article"
        destructive
        onConfirm={() => {
          if (pendingDelete) return handleDelete(pendingDelete.id);
        }}
      />
    </>
  );
}
