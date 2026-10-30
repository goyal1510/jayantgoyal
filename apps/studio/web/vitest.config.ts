import { serverTestAliases } from "../../../scripts/vitest-server-aliases";
import { fileURLToPath } from "node:url";

import { defineProject } from "vitest/config";

export default defineProject({
  oxc: {
    jsx: { runtime: "automatic" },
  },
  resolve: {
    alias: [
      ...serverTestAliases,
      {
        find: "@",
        replacement: fileURLToPath(new URL("./src", import.meta.url)),
      },
    ],
  },
  test: {
    name: "studio-web",
    environment: "node",

    include: ["src/**/*.test.ts"],
  },
});
