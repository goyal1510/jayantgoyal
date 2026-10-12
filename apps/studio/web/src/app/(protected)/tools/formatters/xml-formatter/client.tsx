"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { formatXml } from "@/lib/tools/xml-data";
export default function Converter() {
  return (
    <TextWorkbench
      inputLabel="XML input"
      outputLabel="XML output"
      transform={formatXml}
      description="XML mappings use @_attributes and #text. XML serialization preserves node order; it does not add indentation that could change mixed-content text."
    />
  );
}
