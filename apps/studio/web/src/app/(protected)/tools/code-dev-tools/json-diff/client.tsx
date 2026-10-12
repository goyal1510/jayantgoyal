"use client";
import { DiffWorkbench } from "@/components/tools/diff-workbench";
import { jsonDiff } from "@/lib/tools/diff-data";
export default function Comparison() {
  return <DiffWorkbench compare={jsonDiff} />;
}
