"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { convertStructured } from "@/lib/tools/structured-data";
const transform = (input: string) => convertStructured(input, "toml", "yaml");
export default function Converter() {
  return (
    <TextWorkbench
      inputLabel="TOML input"
      outputLabel="YAML output"
      transform={transform}
    />
  );
}
