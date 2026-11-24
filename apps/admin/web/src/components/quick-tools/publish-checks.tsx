"use client";

import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  CircleCheck,
  TriangleAlert,
} from "lucide-react";
import { badgeVariants } from "@jayantgoyal/web-ui/badge";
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
  collapsible = false,
  readOnly = false,
}: {
  post: PortfolioBlogWriteInput;
  editHref?: string;
  collapsible?: boolean;
  readOnly?: boolean;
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

  const hasIssues = checks.length > 0;
  const Icon = hasIssues ? TriangleAlert : CircleCheck;
  const tone = hasIssues ? "warning" : "success";
  const heading = (
    <>
      <Icon
        className={
          hasIssues
            ? "size-4 text-amber-700 dark:text-amber-300"
            : "size-4 text-emerald-700 dark:text-emerald-300"
        }
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 font-semibold">
        {collapsible
          ? "Publish Checks"
          : hasIssues
            ? "Needs Attention"
            : "Checks Passed"}
      </span>
      <span className={badgeVariants({ variant: tone })}>
        {hasIssues
          ? `${checks.length} ${checks.length === 1 ? "item" : "items"}`
          : "Passed"}
      </span>
    </>
  );
  const findings = (
    <div className="space-y-2 border-t p-2.5">
      {hasIssues && (
        <ul className="space-y-1">
          {checks.map(({ field, label }) => (
            <li key={field}>
              {readOnly ? (
                <p className="px-2 py-1.5 text-sm">{label}</p>
              ) : (
                <Button
                  asChild={Boolean(editHref)}
                  type={editHref ? undefined : "button"}
                  variant="ghost"
                  className="h-auto min-h-9 w-full justify-between whitespace-normal px-2 py-1.5 text-left text-amber-900 hover:bg-amber-100 hover:text-amber-950 dark:text-amber-200 dark:hover:bg-amber-400/15 dark:hover:text-amber-100"
                  onClick={
                    editHref
                      ? undefined
                      : () => {
                          const target = document.getElementById(field);
                          target?.focus();
                          target?.scrollIntoView({ block: "nearest" });
                        }
                  }
                >
                  {editHref ? (
                    <Link
                      href={`${editHref}${editHref.includes("?") ? "&" : "?"}field=${field}`}
                    >
                      <span>{label}</span>
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <span>{label}</span>
                      <ChevronRight aria-hidden="true" />
                    </>
                  )}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="px-2 text-xs text-muted-foreground">
        Checks link format only.
      </p>
    </div>
  );

  const surface = hasIssues
    ? "rounded-lg border border-amber-200 bg-amber-50/70 dark:border-amber-400/30 dark:bg-amber-400/10"
    : "rounded-lg border border-emerald-200 bg-emerald-50/70 dark:border-emerald-400/30 dark:bg-emerald-400/10";
  const header = "flex min-h-11 items-center gap-2 px-3 py-2 text-sm";

  return collapsible ? (
    <details className={`group ${surface}`}>
      <summary
        className={`${header} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
      >
        {heading}
        <ChevronDown
          className="size-4 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      {findings}
    </details>
  ) : (
    <div className={surface}>
      <div className={header}>{heading}</div>
      {findings}
    </div>
  );
}
