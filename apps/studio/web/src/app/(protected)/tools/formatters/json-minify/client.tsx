"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { formatJson } from "@/lib/tools/structured-data";
const transform = (input: string) => formatJson(input, true);
export default function Formatter() {
  return (
    <TextWorkbench
      inputLabel="JSON input"
      outputLabel="JSON output"
      transform={transform}
      description=""
    />
  );
}
