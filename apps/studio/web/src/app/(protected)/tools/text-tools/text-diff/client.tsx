"use client";
import { DiffWorkbench } from "@/components/tools/diff-workbench";
import { textDiff } from "@/lib/tools/diff-data";
export default function Comparison() {
  return <DiffWorkbench compare={textDiff} />;
}
