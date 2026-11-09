"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@jayantgoyal/web-ui/button";
import { SelectField } from "@jayantgoyal/web-ui/select-field";
import {
  getBlogPublicationState,
  type PortfolioBlogPostRecord,
} from "@jayantgoyal/portfolio-contracts";
import { PublishChecks } from "./publish-checks";

type QueuePost = Pick<
  PortfolioBlogPostRecord,
  "id" | "title" | "is_published" | "is_visible" | "published_at"
>;

function editPost(id: string) {
  return `/portfolio/blog?edit=${encodeURIComponent(id)}`;
}

export function QuickBlogTool({ checks = false }: { checks?: boolean }) {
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
  }, [refresh]);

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
  }, [checks, selected, refresh]);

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
        <Button size="sm" variant="outline" onClick={reload}>
          Retry
        </Button>
      </div>
    );
  if (!posts)
    return (
      <p role="status" className="text-sm">
        Loading articles…
      </p>
    );
  if (!posts.length)
    return <p className="text-sm text-muted-foreground">No articles yet.</p>;

  return (
    <div className="space-y-3">
      {checks ? (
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
            <PublishChecks post={post} editHref={editPost(post.id)} />
          ) : (
            selected && (
              <p role="status" className="text-sm">
                Checking article…
              </p>
            )
          )}
        </>
      ) : (
        <ul className="divide-y rounded-lg border px-3">
          {posts.map((item) => (
            <li key={item.id} className="space-y-1 py-3">
              <Link
                href={editPost(item.id)}
                className="block break-words text-sm font-medium underline-offset-4 hover:underline"
              >
                {item.title}
              </Link>
              <p className="text-xs capitalize text-muted-foreground">
                {getBlogPublicationState(item)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between gap-2">
        <Link className="text-sm underline" href="/portfolio/blog">
          Open Blog
        </Link>
        <Button size="sm" variant="ghost" onClick={reload}>
          Refresh
        </Button>
      </div>
    </div>
  );
}
