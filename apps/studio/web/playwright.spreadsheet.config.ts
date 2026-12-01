import { defineConfig } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default defineConfig({
  testDir: "./tests/spreadsheet",
  outputDir: join(tmpdir(), "studio-spreadsheet-playwright"),
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  reporter: "list",
  use: { baseURL: "http://localhost:3001", trace: "retain-on-failure" },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3001/spreadsheet-lab",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
