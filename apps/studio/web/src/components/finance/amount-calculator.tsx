"use client";
import { Calculator, Delete } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { Field, FieldDescription } from "@jayantgoyal/web-ui/field";
import { InputGroup } from "@jayantgoyal/web-ui/input-group";
import { calculateRecordAmount } from "@/lib/finance/amount-expression";
import { amountInput, money } from "@/lib/finance/money";
export function AmountCalculator({
  expression,
  onChange,
  currency,
  disabled,
}: {
  expression: string;
  onChange: (value: string) => void;
  currency: string;
  disabled: boolean;
}) {
  let result: ReturnType<typeof calculateRecordAmount> | undefined,
    error = "";
  if (expression.trim()) {
    try {
      result = calculateRecordAmount(expression, currency);
    } catch (e) {
      error = e instanceof Error ? e.message : "Check your calculation.";
    }
  }
  function append(value: string) {
    if (expression.length < 200) onChange(expression + value);
  }
  return (
    <section className="space-y-4 border-t border-border/70 pt-5">
      <div className="flex items-center gap-2">
        <Calculator className="size-4" aria-hidden="true" />
        <Label htmlFor="record-expression">Amount & calculator</Label>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0 space-y-3">
          <Field>
            <InputGroup>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 text-xs font-medium text-muted-foreground"
              >
                {currency}
              </span>
              <Input
                id="record-expression"
                value={expression}
                maxLength={200}
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. (250 + 100) / 2"
                onChange={(e) => onChange(e.target.value)}
                disabled={disabled}
                className="h-14 rounded-xl pl-14 font-mono text-lg"
                aria-invalid={!!error}
                aria-describedby="amount-help amount-result"
              />
            </InputGroup>
            <FieldDescription id="amount-help">
              Type an amount or calculate with +, −, ×, ÷ and parentheses.
            </FieldDescription>
          </Field>
          <div
            id="amount-result"
            aria-live="polite"
            className="rounded-2xl border bg-muted/30 p-4"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Amount to record · {currency}
            </p>
            <p className="mt-2 break-all text-3xl font-semibold tabular-nums tracking-tight">
              {result ? money(result.minor, currency) : "—"}
            </p>
            {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
            {result?.negative && (
              <p className="mt-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">
                Your result is negative. We’ll record its positive value;
                Income, Expense or Transfer determines the direction.
              </p>
            )}
            {result?.rounded && (
              <p className="mt-2 text-xs text-muted-foreground">
                Rounded to{" "}
                {currency === "JPY" ? "whole units" : "two decimal places"} for{" "}
                {currency}.
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={disabled || !result}
            onClick={() => {
              if (result) onChange(amountInput(result.minor, currency));
            }}
          >
            Use calculated amount
          </Button>
        </div>
        <div className="space-y-2">
          <div
            className="grid grid-cols-4 gap-2"
            aria-label="Amount calculator keypad"
          >
            {[
              "7",
              "8",
              "9",
              "/",
              "4",
              "5",
              "6",
              "*",
              "1",
              "2",
              "3",
              "-",
              "0",
              ".",
              "C",
              "+",
            ].map((key) => (
              <Button
                key={key}
                type="button"
                variant="outline"
                disabled={disabled}
                className="h-12 rounded-xl font-mono text-base shadow-none"
                aria-label={
                  key === "C"
                    ? "Clear amount"
                    : key === "/"
                      ? "Divide"
                      : key === "*"
                        ? "Multiply"
                        : key === "-"
                          ? "Subtract"
                          : key === "+"
                            ? "Add"
                            : key
                }
                onClick={() => (key === "C" ? onChange("") : append(key))}
              >
                {key === "/"
                  ? "÷"
                  : key === "*"
                    ? "×"
                    : key === "-"
                      ? "−"
                      : key}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => append("(")}
              aria-label="Open parenthesis"
            >
              (
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => append(")")}
              aria-label="Close parenthesis"
            >
              )
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={disabled || !expression}
              aria-label="Delete last character"
              onClick={() => onChange(expression.slice(0, -1))}
            >
              <Delete className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
