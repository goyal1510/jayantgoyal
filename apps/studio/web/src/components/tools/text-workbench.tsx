"use client";

import { useMemo, useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Label } from "@jayantgoyal/web-ui/label";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { copyToolText } from "@/lib/tools/clipboard";

interface Props {
  inputLabel: string;
  outputLabel: string;
  transform: (input: string) => string;
  placeholder?: string;
  description?: string;
}

/** Browser-local input/output surface; errors never become copyable results. */
export function TextWorkbench({
  inputLabel,
  outputLabel,
  transform,
  placeholder,
  description,
}: Props) {
  const [input, setInput] = useState("");
  const [mobileView, setMobileView] = useState<"input" | "result">("input");
  const result = useMemo(() => {
    if (!input) return { output: "", error: "" };
    if (input.length > 100_000)
      return { output: "", error: "Use 100,000 characters or fewer." };
    try {
      return { output: transform(input), error: "" };
    } catch (error) {
      return {
        output: "",
        error:
          error instanceof Error ? error.message : "Unable to process input.",
      };
    }
  }, [input, transform]);
  return (
    <div className="min-w-0 space-y-4">
      <div
        className="flex gap-2 md:hidden"
        role="group"
        aria-label="Editor view"
      >
        <Button
          variant={mobileView === "input" ? "default" : "outline"}
          className="min-h-11 flex-1"
          aria-pressed={mobileView === "input"}
          onClick={() => setMobileView("input")}
        >
          Input
        </Button>
        <Button
          variant={mobileView === "result" ? "default" : "outline"}
          className="min-h-11 flex-1"
          aria-pressed={mobileView === "result"}
          onClick={() => setMobileView("result")}
        >
          Result
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          disabled={!input}
          onClick={() => setInput("")}
        >
          Clear
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          disabled={!result.output}
          onClick={() => void copyToolText(result.output)}
        >
          Copy result
        </Button>
        <Button
          variant="outline"
          className="hidden min-h-11 md:inline-flex"
          disabled={!result.output}
          onClick={() => {
            setInput(result.output);
            setMobileView("input");
          }}
        >
          Use result as input
        </Button>
      </div>
      <div className="grid min-w-0 gap-3 md:grid-cols-2 md:gap-5">
        <div
          className={`min-w-0 space-y-2 ${mobileView === "input" ? "" : "hidden md:block"}`}
        >
          <Label htmlFor="workbench-input">{inputLabel}</Label>
          <Textarea
            id="workbench-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={placeholder}
            data-workbench-editor=""
            className="h-[clamp(7rem,32dvh,18rem)] min-h-28 font-mono text-base md:h-auto md:min-h-80"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="none"
            aria-invalid={!!result.error}
            aria-describedby={result.error ? "workbench-error" : undefined}
          />
          <p
            id="workbench-error"
            role="status"
            className="text-sm text-destructive"
          >
            {result.error}
          </p>
        </div>
        <div
          className={`min-w-0 space-y-2 ${mobileView === "result" ? "" : "hidden md:block"}`}
        >
          <Label htmlFor="workbench-output">{outputLabel}</Label>
          <Textarea
            id="workbench-output"
            value={result.output}
            readOnly
            data-workbench-editor=""
            className="h-[clamp(7rem,32dvh,18rem)] min-h-28 font-mono text-base md:h-auto md:min-h-80"
            spellCheck={false}
            placeholder="Result appears here"
          />
        </div>
      </div>
      {mobileView === "result" && result.error && (
        <p role="status" className="text-sm text-destructive md:hidden">
          {result.error}
        </p>
      )}
      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer py-2">More options</summary>
        <Button
          variant="outline"
          className="mb-3 min-h-11 md:hidden"
          disabled={!result.output}
          onClick={() => {
            setInput(result.output);
            setMobileView("input");
          }}
        >
          Use result as input
        </Button>
        <p>
          Processed in your browser. Input is not uploaded or saved.
          {description && ` ${description}`}
        </p>
      </details>
    </div>
  );
}
