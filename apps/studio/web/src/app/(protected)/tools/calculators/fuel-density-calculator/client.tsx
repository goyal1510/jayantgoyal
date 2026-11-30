"use client";

import { useState } from "react";
import { Copy, RotateCcw } from "lucide-react";
import { Button } from "@jayantgoyal/web-ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { copyToolText } from "@/lib/tools/clipboard";
import { calculateFuelDensity } from "@/lib/tools/fuel-density";

export default function FuelDensityCalculatorClient() {
  const [density, setDensity] = useState("");
  const [temperature, setTemperature] = useState("");
  const complete = density.trim() !== "" && temperature.trim() !== "";
  const result = complete
    ? calculateFuelDensity(Number(density), Number(temperature))
    : null;
  const formatted = result?.densityAt15?.toFixed(1);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-lg sm:text-2xl">
              Sample Readings
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              disabled={!density && !temperature}
              aria-label="Clear readings"
              onClick={() => {
                setDensity("");
                setTemperature("");
              }}
            >
              <RotateCcw className="size-4" /> Clear
            </Button>
          </div>
          <CardDescription>
            Enter density and temperature from the same fuel sample.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fuel-density">Observed density (kg/m³)</Label>
              <Input
                id="fuel-density"
                type="number"
                inputMode="decimal"
                min={600}
                max={1100}
                step="any"
                placeholder="745.0"
                value={density}
                onChange={(event) => setDensity(event.target.value)}
                aria-describedby="reading-help density-error"
                aria-invalid={Boolean(result?.error)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fuel-temperature">Sample temperature (°C)</Label>
              <Input
                id="fuel-temperature"
                type="number"
                inputMode="decimal"
                min={0}
                max={55}
                step="any"
                placeholder="30.0"
                value={temperature}
                onChange={(event) => setTemperature(event.target.value)}
                aria-describedby="reading-help density-error"
                aria-invalid={Boolean(result?.error)}
              />
            </div>
          </div>
          <p id="reading-help" className="text-sm text-muted-foreground">
            Use a glass hydrometer calibrated at 15°C. Temperature: 0–55°C.
          </p>
          <p
            id="density-error"
            role="alert"
            className="text-sm text-destructive empty:hidden"
          >
            {result?.error}
          </p>
        </CardContent>
      </Card>

      <div aria-live="polite" aria-atomic="true">
        {formatted && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="text-lg sm:text-2xl">
                  Density At 15°C
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void copyToolText(
                      `Density at 15°C: ${formatted} kg/m³\nObserved: ${density} kg/m³ at ${temperature}°C\nASTM Table 53B (1980) equation-based estimate; printed-table rounding may differ.`,
                      "Density result copied",
                    )
                  }
                >
                  <Copy className="size-4" /> Copy
                </Button>
              </div>
              <CardDescription>
                ASTM Table 53B · Calculated estimate
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-3xl font-bold tabular-nums">
                {formatted}{" "}
                <span className="text-base font-normal text-muted-foreground">
                  kg/m³
                </span>
              </p>
              <p className="text-sm text-muted-foreground">
                Includes glass correction. Check against your approved book
                before official recording; printed-table rounding may differ.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
