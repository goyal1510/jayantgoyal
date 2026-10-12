"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { jsonToXml } from "@/lib/tools/xml-data";
export default function Converter() {
  return (
    <TextWorkbench
      inputLabel="JSON to XML input"
      outputLabel="JSON to XML output"
      transform={jsonToXml}
      description="XML mappings use @_attributes and #text. XML serialization preserves node order; it does not add indentation that could change mixed-content text."
    />
  );
}
