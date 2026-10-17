"use client";

import { SelectField } from "@jayantgoyal/web-ui/select-field";
import { copyToolText } from "@/lib/tools/clipboard";

import * as React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@jayantgoyal/web-ui/card";
import { Input } from "@jayantgoyal/web-ui/input";
import { Label } from "@jayantgoyal/web-ui/label";
import { Copy } from "lucide-react";

function convertTemperature(value: number, from: string, to: string): number {
  // Convert to Celsius first
  let celsius = 0;

  switch (from) {
    case "Celsius":
      celsius = value;
      break;
    case "Fahrenheit":
      celsius = ((value - 32) * 5) / 9;
      break;
    case "Kelvin":
      celsius = value - 273.15;
      break;
    case "Rankine":
      celsius = ((value - 491.67) * 5) / 9;
      break;
    case "Delisle":
      celsius = 100 - (value * 2) / 3;
      break;
    case "Newton":
      celsius = (value * 100) / 33;
      break;
    case "Reaumur":
      celsius = (value * 5) / 4;
      break;
    case "Romer":
      celsius = ((value - 7.5) * 40) / 21;
      break;
    default:
      return value;
  }

  // Convert from Celsius to target
  switch (to) {
    case "Celsius":
      return celsius;
    case "Fahrenheit":
      return (celsius * 9) / 5 + 32;
    case "Kelvin":
      return celsius + 273.15;
    case "Rankine":
      return (celsius * 9) / 5 + 491.67;
    case "Delisle":
      return ((100 - celsius) * 3) / 2;
    case "Newton":
      return (celsius * 33) / 100;
    case "Reaumur":
      return (celsius * 4) / 5;
    case "Romer":
      return (celsius * 21) / 40 + 7.5;
    default:
      return celsius;
  }
}

const units = [
  "Celsius",
  "Fahrenheit",
  "Kelvin",
  "Rankine",
  "Delisle",
  "Newton",
  "Reaumur",
  "Romer",
];

export default function TemperatureConverterClient() {
  const [input, setInput] = React.useState("");
  const [fromUnit, setFromUnit] = React.useState("Celsius");
  const [results, setResults] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (!input.trim()) {
      setResults({});
      return;
    }

    const value = parseFloat(input);
    if (isNaN(value)) {
      setResults({});
      return;
    }

    const newResults: Record<string, string> = {};
    units.forEach((unit) => {
      if (unit !== fromUnit) {
        const converted = convertTemperature(value, fromUnit, unit);
        newResults[unit] = converted.toFixed(2);
      } else {
        newResults[unit] = value.toString();
      }
    });
    setResults(newResults);
  }, [input, fromUnit]);

  const copyToClipboard = (text: string) => {
    void copyToolText(text, "Copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Input</CardTitle>
          <CardDescription>Enter temperature value</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="from-unit">From Unit</Label>
            <SelectField
              id="from-unit"
              value={fromUnit}
              onValueChange={(value) => setFromUnit(value)}
              className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm"
            >
              {units.map((unit) => (
                <option key={unit} value={unit}>
                  {unit} (
                  {unit === "Celsius"
                    ? "°C"
                    : unit === "Fahrenheit"
                      ? "°F"
                      : unit === "Kelvin"
                        ? "K"
                        : unit}
                  )
                </option>
              ))}
            </SelectField>
          </div>

          <div className="space-y-2">
            <Label htmlFor="input">Temperature</Label>
            <Input
              id="input"
              type="number"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter temperature..."
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Converted Values</CardTitle>
          <CardDescription>All temperature scales</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {units.map((unit) => (
            <div key={unit} className="space-y-2">
              <Label>{unit}</Label>
              <div className="flex gap-2">
                <Input
                  value={results[unit] || ""}
                  readOnly
                  className="font-mono"
                />
                <button
                  onClick={() => copyToClipboard(results[unit] || "")}
                  disabled={!results[unit]}
                  className="cursor-pointer px-3 border rounded-md hover:bg-accent disabled:opacity-50"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
