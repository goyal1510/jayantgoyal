"use client";

import { useRef, useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import { Card } from "@jayantgoyal/web-ui/card";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { calculateFuelDensity } from "@/lib/tools/fuel-density";
import { FuelDensityComparison } from "./comparison-row";

export default function FuelDensityCalculatorClient() {
  const [originals, setOriginals] = useState([{ id: 0, value: "" }]);
  const nextOriginalId = useRef(1);
  const [focusOriginalId, setFocusOriginalId] = useState<number | null>(null);
  const [density, setDensity] = useState("");
  const [temperature, setTemperature] = useState("");
  const complete = density.trim() !== "" && temperature.trim() !== "";
  const result = complete
    ? calculateFuelDensity(Number(density), Number(temperature))
    : null;
  const formatted = result?.densityAt15?.toFixed(1);

  return (
    <Card className="space-y-2 border-0 bg-transparent p-0 shadow-none sm:border sm:bg-card sm:p-4 sm:shadow-sm">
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
            className="flex h-10 items-center rounded-md border border-input bg-background px-2 text-base font-semibold tabular-nums sm:text-xl"
          >
            {formatted ?? "—"}
            <span className="sr-only"> kg/m³</span>
          </output>
        </div>
      </div>
      <div className="space-y-2">
        {originals.map((original, index) => (
          <FuelDensityComparison
            key={original.id}
            index={index}
            value={original.value}
            correctedDensity={result?.densityAt15}
            focusOnMount={focusOriginalId === original.id}
            removable={originals.length > 1}
            onChange={(value) =>
              setOriginals((rows) =>
                rows.map((row) =>
                  row.id === original.id ? { ...row, value } : row,
                ),
              )
            }
            onRemove={() =>
              setOriginals((rows) =>
                rows.filter((row) => row.id !== original.id),
              )
            }
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          disabled={
            !originals.some((row) => row.value) &&
            !density &&
            !temperature &&
            originals.length === 1
          }
          aria-label="Reset calculator"
          title="Reset calculator"
          onClick={() => {
            setOriginals([{ id: 0, value: "" }]);
            setFocusOriginalId(null);
            setDensity("");
            setTemperature("");
          }}
        >
          <RotateCcw className="size-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="size-11"
          aria-label="Add original density"
          title="Add original density"
          onClick={() => {
            const id = nextOriginalId.current++;
            setFocusOriginalId(id);
            setOriginals((rows) => [...rows, { id, value: "" }]);
          }}
        >
          <Plus className="size-4" />
        </Button>
      </div>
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
