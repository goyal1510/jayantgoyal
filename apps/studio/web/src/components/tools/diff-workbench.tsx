"use client";
import { useMemo, useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Label } from "@jayantgoyal/web-ui/label";
import { Textarea } from "@jayantgoyal/web-ui/textarea";
import { copyToolText } from "@/lib/tools/clipboard";

export function DiffWorkbench({
  compare,
}: {
  compare: (before: string, after: string) => string;
}) {
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const result = useMemo(() => {
    if (!before && !after) return { output: "", error: "" };
    if (before.length + after.length > 100_000)
      return { output: "", error: "Use 100,000 total characters or fewer." };
    try {
      return { output: compare(before, after), error: "" };
    } catch (error) {
      return {
        output: "",
        error: error instanceof Error ? error.message : "Unable to compare.",
      };
    }
  }, [before, after, compare]);
  return (
    <div className="min-w-0 space-y-4">
      <p className="text-sm text-muted-foreground">
        Comparison stays in your browser. Input is not uploaded or saved.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            setBefore("");
            setAfter("");
          }}
        >
          Clear
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setBefore(after);
            setAfter(before);
          }}
        >
          Swap
        </Button>
        <Button
          disabled={!result.output}
          onClick={() => void copyToolText(result.output)}
        >
          Copy result
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {(["before", "after"] as const).map((side) => (
          <div key={side} className="min-w-0 space-y-2">
            <Label htmlFor={`diff-${side}`}>
              {side === "before" ? "Before" : "After"}
            </Label>
            <Textarea
              id={`diff-${side}`}
              value={side === "before" ? before : after}
              onChange={(e) =>
                (side === "before" ? setBefore : setAfter)(e.target.value)
              }
              spellCheck={false}
              className="min-h-64 font-mono"
            />
          </div>
        ))}
      </div>
      <p role="status" className="text-sm text-destructive">
        {result.error}
      </p>
      <Label htmlFor="diff-result">Differences</Label>
      <Textarea
        id="diff-result"
        value={result.output}
        readOnly
        className="min-h-48 font-mono"
      />
    </div>
  );
}
