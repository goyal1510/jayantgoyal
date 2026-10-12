"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { convertStructured } from "@/lib/tools/structured-data";
const transform = (input: string) => convertStructured(input, "json", "toml");
export default function Converter() {
  return (
    <TextWorkbench
      inputLabel="JSON input"
      outputLabel="TOML output"
      transform={transform}
    />
  );
}
