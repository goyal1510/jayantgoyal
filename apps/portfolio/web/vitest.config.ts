import { serverTestAliases } from "../../../scripts/vitest-server-aliases";
import { fileURLToPath } from "node:url";

import { defineProject } from "vitest/config";

export default defineProject({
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
    name: "portfolio-web",
    environment: "node",

    include: ["src/**/*.test.ts", "next.config.test.ts"],
  },
});
