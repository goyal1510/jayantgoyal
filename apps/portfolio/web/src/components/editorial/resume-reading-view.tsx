"use client";

import { useEffect, useState } from "react";
import { useDocumentContext } from "react-pdf";

import {
  buildResumeReadingBlocks,
  type ResumeReadingBlock,
} from "@/lib/portfolio/resume-reading-content";

function ReadingText({ block }: { block: ResumeReadingBlock }) {
  return block.runs.map((run, index) => (
    <span key={index}>
      {index > 0 && " "}
      {run.href ? (
        <a href={run.href} target="_blank" rel="noopener noreferrer">
          {run.text}
        </a>
      ) : (
        run.text
      )}
    </span>
  ));
}

/** Preserve consecutive bullets and labelled fields as semantic lists. */
function ReadingBlocks({ blocks }: { blocks: ResumeReadingBlock[] }) {
  const groups: ResumeReadingBlock[][] = [];
  for (const block of blocks) {
    const previous = groups.at(-1);
    if (
      (block.kind === "bullet" || block.kind === "field") &&
      previous?.[0]?.kind === block.kind
    )
      previous.push(block);
    else groups.push([block]);
  }
  return groups.map((group, index) => {
    const block = group[0];
    if (!block) return null;
    if (
      block.kind === "paragraph" &&
      block.runs.filter((run) => run.href).length > 1 &&
      block.runs.every((run) => run.href || run.text === "|")
    )
      return (
        <ul key={index} className="resume-reading__contacts">
          {block.runs
            .filter((run) => run.href)
            .map((run, linkIndex) => (
              <li key={linkIndex}>
                <a href={run.href} target="_blank" rel="noopener noreferrer">
                  {run.text}
                </a>
              </li>
            ))}
        </ul>
      );
    if (block.kind === "bullet" || block.kind === "field")
      return (
        <ul key={index} className="resume-reading__list">
          {group.map((entry, itemIndex) => (
            <li key={itemIndex} className={`resume-reading__${entry.kind}`}>
              <ReadingText block={entry} />
            </li>
          ))}
        </ul>
      );
    const Tag =
      block.kind === "title"
        ? "h2"
        : block.kind === "heading"
          ? "h2"
          : block.kind === "subheading"
            ? index === 0
              ? "p"
              : "h3"
            : "p";
    return (
      <Tag key={index} className={`resume-reading__${block.kind}`}>
        <ReadingText block={block} />
      </Tag>
    );
  });
}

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
          <ReadingBlocks
            blocks={
              pageIndex === 0 && blocks[0]?.kind === "title"
                ? blocks.slice(1)
                : blocks
            }
          />
        </div>
      ))}
    </article>
  );
}
