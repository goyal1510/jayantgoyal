"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Badge } from "@jayantgoyal/web-ui/badge";
import { Button } from "@jayantgoyal/web-ui/button";
import { PendingIndicator } from "@jayantgoyal/web-ui/pending-indicator";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import {
  getBlogPublicationState,
  type PortfolioBlogPostRecord,
} from "@jayantgoyal/portfolio-contracts";
import { blogPostHref } from "@/lib/blog-routes";
import { PublishChecks } from "./publish-checks";

type QueuePost = Pick<
  PortfolioBlogPostRecord,
  "id" | "title" | "is_published" | "is_visible" | "published_at"
>;

export function QuickBlogTool({
  checks = false,
  canEdit = false,
}: {
  checks?: boolean;
  canEdit?: boolean;
}) {
  const pathname = usePathname();
  const [posts, setPosts] = useState<QueuePost[]>();
  const [selected, setSelected] = useState("");
  const [post, setPost] = useState<PortfolioBlogPostRecord>();
  const [error, setError] = useState("");
  const [checkError, setCheckError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/blog/blog_posts?view=queue", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load the content queue.");
        const result = (await response.json()) as { data: QueuePost[] };
        if (!controller.signal.aborted) setPosts(result.data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Could not load the content queue.");
      });
    return () => controller.abort();
  }, [refresh, pathname]);

  useEffect(() => {
    if (!checks || !selected) return;
    const controller = new AbortController();
    void fetch(`/api/blog/blog_posts?id=${encodeURIComponent(selected)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load the article.");
        const result = (await response.json()) as {
          data: PortfolioBlogPostRecord;
        };
        if (!controller.signal.aborted) setPost(result.data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setCheckError("Could not load the article.");
      });
    return () => controller.abort();
  }, [checks, selected, refresh, pathname]);

  function reload() {
    setError("");
    setCheckError("");
    setPost(undefined);
    setRefresh((count) => count + 1);
  }

  if (error)
    return (
      <div className="space-y-2">
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
        <Button size="sm" variant="outline" className="w-full" onClick={reload}>
          Retry
        </Button>
      </div>
    );
  if (!posts)
    return <PendingIndicator label="Loading articles" className="min-h-24" />;

  return (
    <div className="space-y-3">
      {posts.length > 0 &&
        (checks ? (
          <>
            <SelectField
              aria-label="Article to check"
              value={selected}
              onValueChange={(id) => {
                setSelected(id);
                setPost(undefined);
                setCheckError("");
              }}
            >
              <option value="">Choose an article</option>
              {posts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </SelectField>
            {checkError ? (
              <p role="alert" className="text-sm text-destructive">
                {checkError}
              </p>
            ) : post ? (
              <PublishChecks
                post={post}
                readOnly={!canEdit}
                editHref={canEdit ? blogPostHref(post.id, true) : undefined}
              />
            ) : (
              selected && (
                <PendingIndicator
                  label="Checking article"
                  className="min-h-12"
                />
              )
            )}
          </>
        ) : (
          <ul className="divide-y rounded-lg border">
            {posts.map((item) => (
              <li key={item.id}>
                <Link
                  href={blogPostHref(item.id)}
                  className="flex items-center justify-between gap-2 rounded-md px-3 py-2.5 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="wrap-break-word text-sm font-medium">
                      {item.title}
                    </p>
                    <QueueStatus post={item} />
                  </div>
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ))}
      <div className="grid grid-cols-2 gap-2">
        <Button asChild size="sm">
          <Link href="/portfolio/blog">Open Blog</Link>
        </Button>
        <Button size="sm" variant="outline" onClick={reload}>
          Refresh
        </Button>
      </div>
    </div>
  );
}

function QueueStatus({ post }: { post: QueuePost }) {
  const status = getBlogPublicationState(post);
  return (
    <Badge
      variant={
        status === "published"
          ? "success"
          : status === "draft"
            ? "warning"
            : "secondary"
      }
      className="w-fit capitalize"
    >
      {status}
    </Badge>
  );
}
