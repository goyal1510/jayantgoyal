"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { convertStructured } from "@/lib/tools/structured-data";
const transform = (input: string) => convertStructured(input, "yaml", "yaml");
export default function Formatter() {
  return (
    <TextWorkbench
      inputLabel="YAML input"
      outputLabel="YAML output"
      transform={transform}
      description="Formatting preserves values; comments are not retained."
    />
  );
}
