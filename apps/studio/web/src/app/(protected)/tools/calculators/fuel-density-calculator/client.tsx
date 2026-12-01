"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Card } from "@jayantgoyal/web-ui/card";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { calculateFuelDensity } from "@/lib/tools/fuel-density";

export default function FuelDensityCalculatorClient() {
  const [original, setOriginal] = useState("");
  const [density, setDensity] = useState("");
  const [temperature, setTemperature] = useState("");
  const complete = density.trim() !== "" && temperature.trim() !== "";
  const result = complete
    ? calculateFuelDensity(Number(density), Number(temperature))
    : null;
  const formatted = result?.densityAt15?.toFixed(1);
  const originalError =
    original.trim() !== "" &&
    (!Number.isFinite(Number(original)) ||
      Number(original) < 653 ||
      Number(original) > 1075)
      ? "Enter an original density from 653 to 1075."
      : null;
  const difference =
    result?.densityAt15 !== undefined &&
    original.trim() !== "" &&
    !originalError
      ? new Intl.NumberFormat("en", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
          signDisplay: "exceptZero",
        }).format(result.densityAt15 - Number(original))
      : null;

  return (
    <Card className="space-y-2 border-0 bg-transparent p-0 shadow-none sm:border sm:bg-card sm:p-4 sm:shadow-sm">
      <div className="flex items-center gap-2">
        <Label htmlFor="fuel-original" className="text-sm">
          Original
        </Label>
        <Input
          id="fuel-original"
          aria-label="Original density"
          className="h-10 w-24 px-2 tabular-nums"
          type="number"
          inputMode="decimal"
          min={653}
          max={1075}
          step="any"
          placeholder="750.0"
          value={original}
          onChange={(event) => setOriginal(event.target.value)}
          aria-describedby={originalError ? "original-error" : undefined}
          aria-invalid={Boolean(originalError)}
        />
        <Button
          className="ml-auto"
          variant="ghost"
          size="sm"
          disabled={!original && !density && !temperature}
          aria-label="Clear readings"
          onClick={() => {
            setOriginal("");
            setDensity("");
            setTemperature("");
          }}
        >
          <RotateCcw className="size-4" /> Clear
        </Button>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-1.5 sm:gap-4">
        <div className="min-w-0 space-y-1">
          <Label
            htmlFor="fuel-density"
            className="block whitespace-nowrap text-xs sm:text-sm"
          >
            Density
          </Label>
          <Input
            id="fuel-density"
            className="h-10 px-2 tabular-nums"
            type="number"
            inputMode="decimal"
            min={600}
            max={1100}
            step="any"
            placeholder="745.0"
            value={density}
            onChange={(event) => setDensity(event.target.value)}
            aria-describedby={result?.error ? "density-error" : undefined}
            aria-invalid={Boolean(result?.error)}
          />
        </div>
        <div className="min-w-0 space-y-1">
          <Label
            htmlFor="fuel-temperature"
            className="block whitespace-nowrap text-xs sm:text-sm"
          >
            Temp. <span className="text-muted-foreground">(°C)</span>
          </Label>
          <Input
            id="fuel-temperature"
            className="h-10 px-2 tabular-nums"
            type="number"
            inputMode="decimal"
            min={0}
            max={55}
            step="any"
            placeholder="30.0"
            value={temperature}
            onChange={(event) => setTemperature(event.target.value)}
            aria-describedby={result?.error ? "density-error" : undefined}
            aria-invalid={Boolean(result?.error)}
          />
        </div>
        <span
          aria-hidden="true"
          className="flex h-10 items-center text-muted-foreground"
        >
          =
        </span>
        <div
          className="min-w-0 space-y-1"
          aria-live="polite"
          aria-atomic="true"
        >
          <p
            id="corrected-density-label"
            className="text-xs font-medium sm:text-sm"
          >
            At 15°C
          </p>
          <output
            aria-labelledby="corrected-density-label"
            htmlFor="fuel-density fuel-temperature"
            className="flex h-10 items-center text-xl font-semibold tabular-nums sm:text-2xl"
          >
            {formatted ?? "—"}
            <span className="sr-only"> kg/m³</span>
          </output>
        </div>
      </div>
      <div className="pt-1">
        <p className="text-sm" aria-live="polite" aria-atomic="true">
          <span className="text-muted-foreground">Difference: </span>
          <output
            htmlFor="fuel-original fuel-density fuel-temperature"
            aria-label="Corrected minus original density"
            className="font-medium tabular-nums"
          >
            {difference ?? "—"}
            <span className="sr-only"> kg/m³</span>
          </output>
        </p>
      </div>
      <p
        id="original-error"
        role="alert"
        className="text-sm text-destructive empty:hidden"
      >
        {originalError}
      </p>
      <p
        id="density-error"
        role="alert"
        className="text-sm text-destructive empty:hidden"
      >
        {result?.error}
      </p>
    </Card>
  );
}
