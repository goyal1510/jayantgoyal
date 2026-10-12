"use client";
import { TextWorkbench } from "@/components/tools/text-workbench";
import { formatSql } from "@/lib/tools/sql-format";
const transform = (input: string) => formatSql(input);
export default function Formatter() {
  return (
    <TextWorkbench
      inputLabel="SQL input"
      outputLabel="SQL output"
      transform={transform}
      description="PostgreSQL syntax. Stored procedures are not supported."
    />
  );
}
