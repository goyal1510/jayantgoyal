import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const checker = resolve("scripts/check-service-role-boundaries.mjs");

/** Executes the real boundary checker against an isolated client-module fixture. */
function checkSource(source, product = "studio") {
  const root = mkdtempSync(join(tmpdir(), "database-browser-boundary-"));
  try {
    const directory = join(root, `apps/${product}/web/src`);
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "client.ts"), source);
    return spawnSync(process.execPath, [checker], {
      cwd: root,
      encoding: "utf8",
    }).status;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("direct SQL browser boundary", () => {
  it.each(["@jayantgoyal/database", "@jayantgoyal/database/node"])(
    "rejects %s in a client module",
    (module) => {
      expect(
        checkSource(`"use client";\nimport { value } from "${module}";`),
      ).toBe(1);
    },
  );

  it("allows credential-free query table/type imports", () => {
    expect(
      checkSource(
        '"use client";\nimport { value } from "@jayantgoyal/database/schema";',
      ),
    ).toBe(0);
  });
});

describe("Supabase credential boundary", () => {
  it.each(["SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"])(
    "rejects %s in browser modules",
    (key) => {
      expect(
        checkSource(`"use client";\nconst key = process.env.${key};`),
      ).toBe(1);
    },
  );
  it.each(["auth", "portfolio"])(
    "rejects privileged credentials in %s",
    (product) => {
      expect(
        checkSource("const key = process.env.SUPABASE_SECRET_KEY;", product),
      ).toBe(1);
    },
  );
});
