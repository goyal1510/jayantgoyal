"use client";
import { useState } from "react";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { convertBase } from "@/lib/tools/integer-base";
import { Label } from "@jayantgoyal/web-ui/label";
export default function IntegerConverter() {
  const [from, setFrom] = useState(10);
  const [to, setTo] = useState(16);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        {(["from", "to"] as const).map((side) => (
          <div key={side}>
            <Label htmlFor={`base-${side}`}>
              {side === "from" ? "Input base" : "Output base"}
            </Label>
            <select
              id={`base-${side}`}
              className="ml-2 min-h-11 rounded border bg-background p-2"
              value={side === "from" ? from : to}
              onChange={(e) =>
                (side === "from" ? setFrom : setTo)(Number(e.target.value))
              }
            >
              {[2, 8, 10, 16].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      <TextWorkbench
        inputLabel="Integer"
        outputLabel="Converted integer"
        transform={(input) => convertBase(input, from, to)}
      />
    </div>
  );
}
