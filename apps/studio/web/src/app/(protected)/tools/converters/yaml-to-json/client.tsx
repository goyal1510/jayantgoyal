"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { convertStructured } from "@/lib/tools/structured-data";
const transform = (input: string) => convertStructured(input, "yaml", "json");
export default function Converter() {
  return (
    <TextWorkbench
      inputLabel="YAML input"
      outputLabel="JSON output"
      transform={transform}
    />
  );
}
