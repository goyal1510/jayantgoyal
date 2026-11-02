"use client";

import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { canonicalEditorialHref } from "@/lib/blog/links";

import { getMermaidSource } from "@/components/editorial/markdown-code";
import { MermaidDiagram } from "@/components/editorial/mermaid-diagram";

const markdownComponents: Components = {
  p: ({ children }) => <p>{children}</p>,
  ul: ({ children }) => <ul>{children}</ul>,
  ol: ({ children }) => <ol>{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
  strong: ({ children }) => <strong>{children}</strong>,
  em: ({ children }) => <em>{children}</em>,
  a: ({ href, children }) => {
    const destination = canonicalEditorialHref(href);
    const isExternal =
      destination?.startsWith("http") || destination?.startsWith("//");
    return (
      <a
        href={destination}
        target={isExternal ? "_blank" : undefined}
        rel={isExternal ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    );
  },
  code: ({ children, className }) => (
    <code className={className}>{children}</code>
  ),
  pre: ({ children }) => {
    const mermaidSource = getMermaidSource(children);
    if (mermaidSource !== null) {
      return <MermaidDiagram source={mermaidSource} />;
    }

    return <pre tabIndex={0}>{children}</pre>;
  },
};

/** Render case-study body copy, including Mermaid architecture fences. */
export function CaseStudyMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
      {content}
    </ReactMarkdown>
  );
}
