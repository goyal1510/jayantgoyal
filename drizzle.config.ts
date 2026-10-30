import { defineConfig } from "drizzle-kit";

// Offline generation only. Supabase owns the single application ledger.
// Use db:generate to emit a Supabase migration and its schema checkpoint.
export default defineConfig({
  dialect: "postgresql",
  schema: "./packages/integrations/database/src/schema/index.ts",
  schemaFilter: ["iam", "studio", "portfolio"],
  out: ".drizzle/generation",
});
