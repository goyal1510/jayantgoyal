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
      <label className="block space-y-1 text-sm font-medium">
        <span>Expression</span>
        <Input
          value={expression}
          maxLength={2000}
          placeholder="100 + 18%"
          required
          onChange={(event) => {
            setExpression(event.target.value);
            setAnswer("");
            setError("");
            setNotice("");
          }}
        />
      </label>
      <p className="text-xs text-muted-foreground">100 + 18% = 118</p>
      <Button type="submit" size="sm">
        Calculate
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {answer && (
        <div className="flex items-center gap-2 rounded-lg border p-2">
          <output className="min-w-0 flex-1 break-all font-mono">
            {answer}
          </output>
          <Button
            type="button"
            size="sm"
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
        </div>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
    </form>
  );
}
