import { fileURLToPath } from "node:url";

// Vitest runs outside Next's server compiler. Map only the server marker and
// source entrypoints; production package exports retain their browser guard.
export const serverTestAliases = [
  {
    find: /^server-only$/,
    replacement: fileURLToPath(
      new URL("../node_modules/server-only/empty.js", import.meta.url),
    ),
  },
  {
    find: /^@jayantgoyal\/database$/,
    replacement: fileURLToPath(
      new URL("../packages/integrations/database/src/node.ts", import.meta.url),
    ),
  },
  {
    find: /^@jayantgoyal\/web-auth\/database$/,
    replacement: fileURLToPath(
      new URL("../packages/web/auth/src/database.ts", import.meta.url),
    ),
  },
];
