import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Pencil } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { CompactPageHeader } from "@jayantgoyal/web-ui/compact-page-header";
import { StatusBadge } from "@jayantgoyal/web-ui/status-badge";
import { getBlogPublicationState } from "@jayantgoyal/portfolio-contracts";
import { MarkdownPreview } from "@/components/portfolio/markdown-preview";
import { PublishChecks } from "@/components/quick-tools/publish-checks";
import { blogPostHref } from "@/lib/blog-routes";
import type { BlogPost } from "@/lib/types";

/** Read-only article details are available independently of create/update permissions. */
export function BlogDetail({
  post,
  canEdit,
}: {
  post: BlogPost;
  canEdit: boolean;
}) {
  return (
    <article className="mx-auto w-full max-w-6xl space-y-6">
      <CompactPageHeader
        title={post.title}
        actions={
          <>
            <Button
              asChild
              variant="outline"
              className="min-h-11 min-w-11"
              title="Back to Blog"
            >
              <Link href="/portfolio/blog" aria-label="Back to Blog">
                <ArrowLeft aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Back to Blog</span>
              </Link>
            </Button>
            {canEdit && (
              <Button asChild className="min-h-11 min-w-11" title="Edit post">
                <Link href={blogPostHref(post.id, true)} aria-label="Edit post">
                  <Pencil aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Edit post</span>
                </Link>
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <StatusBadge status={getBlogPublicationState(post)} />
        {!post.is_visible && <span>Hidden</span>}
        {post.published_at && (
          <time dateTime={post.published_at}>
            {new Date(post.published_at).toLocaleString("en-IN")}
          </time>
        )}
        {!canEdit && <span>You have read-only access.</span>}
      </div>
      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-5">
          {post.cover_image && (
            <Image
              src={post.cover_image}
              alt={post.title}
              width={1200}
              height={630}
              unoptimized
              className="max-h-80 w-full rounded-lg object-cover"
            />
          )}
          {post.excerpt && (
            <p className="text-muted-foreground">{post.excerpt}</p>
          )}
          <MarkdownPreview content={post.content} />
        </div>
        <aside className="min-w-0 space-y-5 text-sm">
          <dl className="space-y-3">
            <div>
              <dt className="font-semibold">Slug</dt>
              <dd className="mt-1 break-all text-muted-foreground">
                {post.slug}
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Tags</dt>
              <dd className="mt-1 break-words text-muted-foreground">
                {post.tags?.join(", ") || "No tags"}
              </dd>
            </div>
          </dl>
          <PublishChecks
            post={post}
            readOnly={!canEdit}
            editHref={canEdit ? blogPostHref(post.id, true) : undefined}
          />
        </aside>
      </div>
    </article>
  );
}
