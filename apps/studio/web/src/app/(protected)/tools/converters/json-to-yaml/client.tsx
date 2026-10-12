"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { convertStructured } from "@/lib/tools/structured-data";
const transform = (input: string) => convertStructured(input, "json", "yaml");
export default function Converter() {
  return (
    <TextWorkbench
      inputLabel="JSON input"
      outputLabel="YAML output"
      transform={transform}
    />
  );
}
