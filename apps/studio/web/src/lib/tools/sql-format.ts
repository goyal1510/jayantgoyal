import { format } from "sql-formatter";

/** Formats PostgreSQL SQL without editing the contents of literals/comments. */
export function formatSql(input: string): string {
  return format(input, { language: "postgresql", tabWidth: 2 });
}
