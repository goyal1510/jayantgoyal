"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { convertStructured } from "@/lib/tools/structured-data";
const transform = (input: string) => convertStructured(input, "yaml", "toml");
export default function Converter() {
  return (
    <TextWorkbench
      inputLabel="YAML input"
      outputLabel="TOML output"
      transform={transform}
    />
  );
}
