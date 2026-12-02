"use client";

import { useId } from "react";
import { X } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";

/** Each reference validates independently and compares against the shared calculated density. */
export function FuelDensityComparison({
  index,
  value,
  correctedDensity,
  focusOnMount,
  removable,
  onChange,
  onRemove,
}: {
  index: number;
  value: string;
  correctedDensity?: number;
  focusOnMount: boolean;
  removable: boolean;
  onChange: (value: string) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const error =
    value.trim() !== "" &&
    (!Number.isFinite(Number(value)) ||
      Number(value) < 653 ||
      Number(value) > 1075)
      ? "Enter an original density from 653 to 1075."
      : null;
  const differenceValue =
    correctedDensity !== undefined && value.trim() !== "" && !error
      ? Number((correctedDensity - Number(value)).toFixed(1))
      : null;
  const difference =
    differenceValue === null
      ? null
      : new Intl.NumberFormat("en", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
          signDisplay: "exceptZero",
        }).format(differenceValue);
  const outsideRange =
    differenceValue !== null && Math.abs(differenceValue) > 3;
  const color =
    differenceValue === null
      ? "border-input bg-background"
      : outsideRange
        ? "border-red-500/40 bg-red-500/5 text-red-600 dark:text-red-400"
        : "border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400";
  return (
    <div className="space-y-1">
      <div
        className={`grid items-end gap-1.5 sm:gap-4 ${removable ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" : "grid-cols-2"}`}
      >
        <div className="min-w-0 space-y-1">
          <Label
            htmlFor={`${id}-original`}
            className="block text-xs sm:text-sm"
          >
            Original{removable ? ` ${index + 1}` : ""}
          </Label>
          <Input
            id={`${id}-original`}
            aria-label={`Original density ${index + 1}`}
            className="h-10 px-2 tabular-nums"
            type="number"
            inputMode="decimal"
            min={653}
            max={1075}
            step="any"
            placeholder="750.0"
            value={value}
            autoFocus={focusOnMount}
            onChange={(event) => onChange(event.target.value)}
            aria-describedby={error ? `${id}-error` : undefined}
            aria-invalid={Boolean(error)}
          />
        </div>
        <div
          className="min-w-0 space-y-1"
          aria-live="polite"
          aria-atomic="true"
        >
          <p id={`${id}-difference`} className="text-xs font-medium sm:text-sm">
            Difference{removable ? ` ${index + 1}` : ""}
          </p>
          <output
            htmlFor={`${id}-original fuel-density fuel-temperature`}
            aria-labelledby={`${id}-difference`}
            className={`flex h-10 items-center rounded-md border px-2 text-base font-semibold tabular-nums sm:text-xl ${color}`}
          >
            {difference ?? "—"}
            <span className="sr-only">
              {" "}
              kg/m³
              {differenceValue !== null
                ? outsideRange
                  ? ", outside the −3 to +3 range"
                  : ", within the −3 to +3 range"
                : ""}
            </span>
          </output>
        </div>
        {removable && (
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={`Remove original density ${index + 1}`}
            title="Remove comparison"
            onClick={onRemove}
          >
            <X className="size-4" />
          </Button>
        )}
      </div>
      <p
        id={`${id}-error`}
        role="alert"
        className="text-sm text-destructive empty:hidden"
      >
        {error}
      </p>
    </div>
  );
}
