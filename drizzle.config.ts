import { defineConfig } from "drizzle-kit";

// Use db:generate and db:migrations:apply for reviewed generation and locked apply.
export default defineConfig({
  dialect: "postgresql",
  schema: "./packages/integrations/database/src/schema/index.ts",
  schemaFilter: ["iam", "studio", "portfolio"],
  out: "drizzle",
});
