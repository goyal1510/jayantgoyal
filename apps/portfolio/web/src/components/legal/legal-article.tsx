"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type {
  PolicyRelease,
  PolicyKey,
} from "@jayantgoyal/web-auth/policy-contract";
import { formatEditorialDate } from "@/lib/blog/date";

const headingId = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");
function headingText(value: ReactNode): string {
  if (typeof value === "string" || typeof value === "number")
    return String(value);
  if (Array.isArray(value)) return value.map(headingText).join("");
  if (value && typeof value === "object" && "props" in value) {
    const props = value.props as { children?: ReactNode };
    return headingText(props.children);
  }
  return "";
}
const titles = {
  terms: "Terms & Conditions",
  privacy: "Privacy Policy",
  cookies: "Cookie Policy",
};

/** Article chrome deliberately reuses Blog's responsive editorial layout classes. */
export function LegalArticle({
  release,
  documentId,
  profileName,
}: {
  release: PolicyRelease;
  documentId: PolicyKey;
  profileName: string;
}) {
  const sections = useMemo(
    () =>
      Array.from(release.content.matchAll(/^##\s+(.+)$/gm), (match) => ({
        label: match[1]!.replace(/[*_`]/g, ""),
        id: headingId(match[1]!.replace(/[*_`]/g, "")),
      })),
    [release.content],
  );
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (entry) setActive(entry.target.id);
      },
      { rootMargin: "-18% 0px -68%", threshold: 0 },
    );
    sections.forEach((s) => {
      const e = document.getElementById(s.id);
      if (e) observer.observe(e);
    });
    return () => observer.disconnect();
  }, [sections]);
  const date = formatEditorialDate(release.effective_at);
  const minutes = Math.max(
    1,
    Math.ceil(release.content.split(/\s+/).length / 220),
  );
  return (
    <article className="shell editorial-article legal-article">
      <header className="editorial-article__header">
        <div className="editorial-article__meta">
          <span className="section-index">Legal / Published policy</span>
          <time dateTime={release.effective_at}>{date}</time>
        </div>
        <div className="editorial-article__headline">
          <h1>{release.title}</h1>
          <div className="editorial-article__summary">
            <p>{release.summary}</p>
            <div className="editorial-article__reading-meta">
              <span>Version {release.version}</span>
              <span>{minutes} min read</span>
              <span>
                {release.product_key === "studio"
                  ? "Studio account terms"
                  : "Across Jayant Goyal’s sites"}
              </span>
            </div>
            <nav
              className="legal-article__policies"
              aria-label="Legal documents"
            >
              {Object.entries(titles).map(([key, title]) => (
                <Link
                  key={key}
                  href={`/${key}`}
                  aria-current={key === documentId ? "page" : undefined}
                >
                  {title}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>
      <div className="editorial-reading-layout">
        <aside className="editorial-article__toc" aria-label="On this page">
          <div>
            <span className="section-index">Inside this policy</span>
            <ol>
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    aria-current={
                      active === section.id ? "location" : undefined
                    }
                  >
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {section.label}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </aside>
        <div className="editorial-prose">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h2: ({ children }) => (
                <h2 id={headingId(headingText(children))}>{children}</h2>
              ),
            }}
          >
            {release.content}
          </ReactMarkdown>
          <section>
            <h2>Questions about this policy?</h2>
            <p>
              <Link href="/contact">Contact {profileName}</Link> for questions
              or privacy requests.
            </p>
          </section>
        </div>
        <aside className="editorial-article__facts" aria-label="Policy details">
          <div>
            <span className="section-index">Policy details</span>
            <dl>
              <div>
                <dt>Published by</dt>
                <dd>
                  <Link href="/about">{profileName}</Link>
                </dd>
              </div>
              <div>
                <dt>Version</dt>
                <dd>{release.version}</dd>
              </div>
              <div>
                <dt>Effective date</dt>
                <dd>{date}</dd>
              </div>
              <div>
                <dt>Account approval</dt>
                <dd>
                  {release.is_required
                    ? "Required for this version"
                    : "Informational notice"}
                </dd>
              </div>
              <div>
                <dt>Reading time</dt>
                <dd>{minutes} minutes</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </article>
  );
}
