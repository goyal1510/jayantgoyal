import type { TextContent, TextItem } from "react-pdf";

type ReadingRun = { text: string; href?: string };
export type ResumeReadingBlock = {
  kind:
    | "title"
    | "heading"
    | "subheading"
    | "paragraph"
    | "bullet"
    | "field"
    | "metadata";
  runs: ReadingRun[];
};
type TextLine = { y: number; x: number; size: number; items: TextItem[] };
type PdfLink = { url: string; rect: [number, number, number, number] };

function safeLinks(annotations: unknown[]): PdfLink[] {
  return annotations.flatMap((annotation) => {
    if (!annotation || typeof annotation !== "object") return [];
    const { url, rect } = annotation as Partial<PdfLink>;
    if (typeof url !== "string" || !Array.isArray(rect) || rect.length !== 4)
      return [];
    if (!rect.every(Number.isFinite)) return [];
    try {
      if (!/^(https?:|mailto:|tel:)$/.test(new URL(url).protocol)) return [];
      return [{ url, rect }];
    } catch {
      return [];
    }
  });
}

/** Reflow PDF text by its geometry, retaining headings, wrapped bullets, and safe annotated links. */
export function buildResumeReadingBlocks(
  content: TextContent,
  annotations: unknown[],
): ResumeReadingBlock[] {
  const items = content.items.filter(
    (item): item is TextItem => "str" in item && Boolean(item.str.trim()),
  );
  const sizes = items
    .map((item) => item.height)
    .filter((size) => size > 0)
    .sort((a, b) => a - b);
  const bodySize = sizes[Math.floor(sizes.length / 2)] ?? 10;
  const lines: TextLine[] = [];
  const links = safeLinks(annotations);
  for (const item of [...items].sort(
    (a, b) => b.transform[5] - a.transform[5],
  )) {
    const y = item.transform[5] as number;
    const x = item.transform[4] as number;
    let line = lines.at(-1);
    if (!line || Math.abs(line.y - y) > 2) {
      line = { y, x, size: item.height, items: [] };
      lines.push(line);
    }
    line.items.push(item);
    line.x = Math.min(line.x, x);
    line.size = Math.max(line.size, item.height);
  }

  const blocks: ResumeReadingBlock[] = [];
  let previousLine: TextLine | undefined;
  for (const line of lines) {
    const ordered = line.items.sort((a, b) => a.transform[4] - b.transform[4]);
    // PDF dates and other right-column details need their own line after reflow.
    const column = ordered.findIndex((item, index) => {
      const previous = ordered[index - 1];
      return (
        previous &&
        item.transform[4] - previous.transform[4] - previous.width >
          bodySize * 3
      );
    });
    const toRun = (item: TextItem): ReadingRun => {
      const x = item.transform[4] + item.width / 2;
      const y = item.transform[5] + item.height / 3;
      const link = links.find(
        ({ rect }) =>
          x >= rect[0] - 1 &&
          x <= rect[2] + 1 &&
          y >= rect[1] - 1 &&
          y <= rect[3] + 1,
      );
      return { text: item.str.trim(), ...(link ? { href: link.url } : {}) };
    };
    const runs = (column > 0 ? ordered.slice(0, column) : ordered).map(toRun);
    const first = runs[0];
    const bullet = /^[•●▪◦]/.test(first?.text ?? "");
    if (bullet && first) first.text = first.text.replace(/^[•●▪◦]\s*/, "");
    const label =
      !first?.href &&
      first?.text.match(/^([A-Za-z][A-Za-z &/,-]{0,45}:)\s*(.*)$/);
    const field = Boolean(label && !label[2]?.startsWith("//"));
    if (field && first && label) {
      first.text = label[1] ?? first.text;
      if (label[2]) runs.splice(1, 0, { text: label[2] });
    }
    const kind: ResumeReadingBlock["kind"] = bullet
      ? "bullet"
      : field
        ? "field"
        : line.size >= bodySize * 1.5
          ? "title"
          : line.size >= bodySize * 1.2
            ? "heading"
            : line.size >= bodySize * 1.025
              ? "subheading"
              : "paragraph";
    const previous = blocks.at(-1);
    const close = previousLine && previousLine.y - line.y <= bodySize * 1.5;
    const continues =
      kind === "paragraph" &&
      close &&
      previousLine &&
      ((previous?.kind === "paragraph" &&
        Math.abs(line.x - previousLine.x) < 3) ||
        ((previous?.kind === "bullet" || previous?.kind === "field") &&
          line.x >= previousLine.x));
    if (continues && previous)
      previous.runs.push(...runs.filter((run) => run.text));
    else blocks.push({ kind, runs: runs.filter((run) => run.text) });
    if (column > 0)
      blocks.push({ kind: "metadata", runs: ordered.slice(column).map(toRun) });
    previousLine = line;
  }
  return blocks;
}
