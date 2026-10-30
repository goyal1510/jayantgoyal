import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const checker = resolve("scripts/check-service-role-boundaries.mjs");

/** Executes the real boundary checker against an isolated client-module fixture. */
function checkImport(module) {
  const root = mkdtempSync(join(tmpdir(), "database-browser-boundary-"));
  try {
    const directory = join(root, "apps/studio/web/src");
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      join(directory, "client.ts"),
      `"use client";\nimport { value } from "${module}";\n`,
    );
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
      expect(checkImport(module)).toBe(1);
    },
  );

  it("allows credential-free query table/type imports", () => {
    expect(checkImport("@jayantgoyal/database/schema")).toBe(0);
  });
});
