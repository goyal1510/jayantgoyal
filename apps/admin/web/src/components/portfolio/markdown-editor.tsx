"use client";

import { useLayoutEffect, useRef } from "react";
import { Bold, Italic, Link2, List, Quote, Code2 } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Textarea } from "@jayantgoyal/web-ui/textarea";

/** Formats the selected Markdown without changing the canonical stored content format. */
export function MarkdownEditor({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    // Opening a long article should start at its beginning, not the end of its controlled value.
    input.current?.setSelectionRange(0, 0);
    if (input.current) input.current.scrollTop = 0;
  }, []);
  function format(prefix: string, suffix = "", line = false) {
    const field = input.current;
    if (!field) return;
    const start = field.selectionStart,
      end = field.selectionEnd;
    const selected = value.slice(start, end);
    const content = line
      ? (selected || "Text")
          .split("\n")
          .map((part) => prefix + part)
          .join("\n")
      : prefix + (selected || "Text") + suffix;
    onChange(value.slice(0, start) + content + value.slice(end));
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start, start + content.length);
    });
  }
  return (
    <div className="overflow-hidden rounded-lg border">
      <div
        role="toolbar"
        aria-label="Markdown formatting"
        className="flex flex-wrap items-center gap-1 border-b px-2 py-1"
      >
        <span className="mr-auto px-2 text-xs text-muted-foreground">
          Markdown
        </span>
        {(
          [
            { label: "Bold", icon: Bold, prefix: "**", suffix: "**" },
            { label: "Italic", icon: Italic, prefix: "*", suffix: "*" },
            {
              label: "Insert link",
              icon: Link2,
              prefix: "[",
              suffix: "](https://example.com)",
            },
            { label: "Bullet list", icon: List, prefix: "- ", line: true },
            { label: "Quote", icon: Quote, prefix: "> ", line: true },
            { label: "Inline code", icon: Code2, prefix: "`", suffix: "`" },
          ] as const
        ).map((item) => (
          <Button
            key={item.label}
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 rounded-md"
            aria-label={item.label}
            title={item.label}
            disabled={disabled}
            onClick={() =>
              format(
                item.prefix,
                "suffix" in item ? item.suffix : "",
                "line" in item,
              )
            }
          >
            <item.icon aria-hidden="true" className="size-4" />
          </Button>
        ))}
      </div>
      <Textarea
        ref={input}
        id="content"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        placeholder="Write your blog post…"
        rows={10}
        required
        className="min-h-[22rem] w-full resize-y rounded-none border-0 p-4 text-base leading-7 shadow-none focus-visible:ring-inset md:min-h-[26rem] md:text-base"
      />
    </div>
  );
}
