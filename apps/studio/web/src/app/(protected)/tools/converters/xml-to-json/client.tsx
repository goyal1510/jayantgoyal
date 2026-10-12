"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { xmlToJson } from "@/lib/tools/xml-data";
export default function Converter() {
  return (
    <TextWorkbench
      inputLabel="XML to JSON input"
      outputLabel="XML to JSON output"
      transform={xmlToJson}
      description="XML mappings use @_attributes and #text. XML serialization preserves node order; it does not add indentation that could change mixed-content text."
    />
  );
}
