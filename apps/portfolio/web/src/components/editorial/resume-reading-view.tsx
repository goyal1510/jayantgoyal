"use client";

import { useEffect, useState } from "react";
import { useDocumentContext } from "react-pdf";

import {
  buildResumeReadingBlocks,
  type ResumeReadingBlock,
} from "@/lib/portfolio/resume-reading-content";

/** Read the current PDF into a fluid mobile layout without maintaining a second résumé source. */
export function ResumeReadingView({
  onUnavailable,
}: {
  onUnavailable: () => void;
}) {
  const { pdf } = useDocumentContext() ?? {};
  const [pages, setPages] = useState<ResumeReadingBlock[][] | null>(null);

  useEffect(() => {
    if (!pdf) return;
    const document = pdf;
    let active = true;
    async function readPages() {
      const result: ResumeReadingBlock[][] = [];
      for (let number = 1; number <= document.numPages; number++) {
        if (!active) return;
        const page = await document.getPage(number);
        const [text, annotations] = await Promise.all([
          page.getTextContent(),
          page.getAnnotations({ intent: "display" }),
        ]);
        const blocks = buildResumeReadingBlocks(text, annotations);
        if (!blocks.length) throw new Error("PDF page has no readable text");
        result.push(blocks);
      }
      if (active) setPages(result);
    }
    void readPages().catch(() => {
      if (active) onUnavailable();
    });
    return () => {
      active = false;
    };
  }, [pdf, onUnavailable]);

  if (!pages) return <p role="status">Loading résumé…</p>;

  return (
    <article className="resume-reading" aria-label="Résumé">
      {pages.map((blocks, pageIndex) => (
        <div key={pageIndex} className="resume-reading__page">
          {blocks.map((block, index) => {
            const Tag =
              block.kind === "title"
                ? "h2"
                : block.kind === "heading"
                  ? "h3"
                  : block.kind === "subheading"
                    ? "h4"
                    : "p";
            return (
              <Tag key={index} className={`resume-reading__${block.kind}`}>
                {block.runs.map((run, runIndex) => (
                  <span key={runIndex}>
                    {runIndex > 0 && " "}
                    {run.href ? (
                      <a
                        href={run.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {run.text}
                      </a>
                    ) : (
                      run.text
                    )}
                  </span>
                ))}
              </Tag>
            );
          })}
        </div>
      ))}
    </article>
  );
}
