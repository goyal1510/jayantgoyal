"use client";

import Link from "next/link";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  isValidPublicUrl,
  type PortfolioBlogWriteInput,
} from "@jayantgoyal/portfolio-contracts";

type CheckField =
  | "title"
  | "slug"
  | "excerpt"
  | "content"
  | "cover_image"
  | "published_at";

export function PublishChecks({
  post,
  editHref,
}: {
  post: PortfolioBlogWriteInput;
  editHref?: string;
}) {
  const malformedLinks = Array.from(
    post.content.matchAll(/\]\(\s*<?([a-z][a-z\d+.-]*:[^\s)>]*)/gi),
  ).some(([, url]) => /^https?:/i.test(url ?? "") && !isValidPublicUrl(url));
  const checks: { field: CheckField; label: string }[] = [];
  if (!post.title.trim()) checks.push({ field: "title", label: "Add a title" });
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug))
    checks.push({ field: "slug", label: "Use a valid slug" });
  if (!post.excerpt?.trim())
    checks.push({
      field: "excerpt",
      label: "Add a summary for the article preview",
    });
  if (!post.content.trim())
    checks.push({ field: "content", label: "Add article content" });
  else if (malformedLinks)
    checks.push({ field: "content", label: "Review malformed web links" });
  if (!post.cover_image || !isValidPublicUrl(post.cover_image))
    checks.push({
      field: "cover_image",
      label: "Add a valid cover image for the social preview",
    });
  if (!post.published_at || !Number.isFinite(Date.parse(post.published_at)))
    checks.push({ field: "published_at", label: "Set the publication date" });

  return (
    <div className="space-y-2">
      {checks.length ? (
        <ul className="space-y-1 text-sm">
          {checks.map(({ field, label }) => (
            <li key={field}>
              {editHref ? (
                <Link
                  className="underline underline-offset-4"
                  href={`${editHref}&field=${field}`}
                >
                  {label}
                </Link>
              ) : (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto whitespace-normal px-0 py-1 text-left"
                  onClick={() => {
                    const target = document.getElementById(field);
                    target?.focus();
                    target?.scrollIntoView({ block: "nearest" });
                  }}
                >
                  {label}
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm">No issues found in this checklist.</p>
      )}
      <p className="text-xs text-muted-foreground">
        Checks link format only. External pages are not fetched.
      </p>
    </div>
  );
}
