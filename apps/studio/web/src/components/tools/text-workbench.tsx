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
      <p className="text-sm text-muted-foreground">
        Processed in your browser. Input is not uploaded or saved.
        {description && ` ${description}`}
      </p>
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
          className="min-h-11"
          disabled={!result.output}
          onClick={() => setInput(result.output)}
        >
          Use result as input
        </Button>
      </div>
      <div className="grid min-w-0 gap-5 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Label htmlFor="workbench-input">{inputLabel}</Label>
          <Textarea
            id="workbench-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={placeholder}
            className="min-h-80 font-mono"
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
        <div className="min-w-0 space-y-2">
          <Label htmlFor="workbench-output">{outputLabel}</Label>
          <Textarea
            id="workbench-output"
            value={result.output}
            readOnly
            className="min-h-80 font-mono"
            spellCheck={false}
            placeholder="Result appears here"
          />
        </div>
      </div>
    </div>
  );
}
