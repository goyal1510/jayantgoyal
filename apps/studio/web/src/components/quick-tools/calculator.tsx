"use client";

import { useState } from "react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { evaluateMath } from "@/lib/tools/math-expression";

export function QuickCalculator() {
  const [expression, setExpression] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        const result = evaluateMath(expression, "calculator");
        setAnswer(
          result.result === null
            ? ""
            : String(Number(result.result.toPrecision(15))),
        );
        setError(result.error ?? "");
        setNotice("");
      }}
    >
      <Input
        aria-label="Calculation"
        className="font-mono"
        value={expression}
        maxLength={2000}
        required
        onChange={(event) => {
          setExpression(event.target.value);
          setAnswer("");
          setError("");
          setNotice("");
        }}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {answer && (
        <output className="block break-all rounded-lg border bg-muted/50 px-3 py-2 text-right font-mono text-lg tabular-nums">
          {answer}
        </output>
      )}
      <div className={answer ? "grid grid-cols-2 gap-2" : "grid"}>
        <Button type="submit">Calculate</Button>
        {answer && (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(answer);
                setNotice("Result copied.");
              } catch {
                setNotice("Clipboard unavailable. Select and copy the result.");
              }
            }}
          >
            Copy
          </Button>
        )}
      </div>
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
    </form>
  );
}
