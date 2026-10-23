import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const toolingRequire = createRequire(
  new URL("../packages/tooling/eslint-config/package.json", import.meta.url),
);
const pluginPath = toolingRequire.resolve(
  "@next/eslint-plugin-next/dist/utils/get-root-dirs.js",
);
const { getRootDirs } = toolingRequire(pluginPath);
const fixture = mkdtempSync(join(tmpdir(), "jg-eslint-roots-"));
for (const app of ["admin", "auth", "portfolio", "studio"]) {
  mkdirSync(join(fixture, "apps", app, "web"), { recursive: true });
}
mkdirSync(join(fixture, "apps", ".hidden", "web"), { recursive: true });
writeFileSync(join(fixture, "apps", "file"), "not a directory");
afterAll(() => rmSync(fixture, { recursive: true, force: true }));

const roots = (rootDir) =>
  getRootDirs({ cwd: fixture, settings: { next: { rootDir } } })
    .map((path) => path.replace(/\/$/, ""))
    .sort();

describe("patched Next ESLint root discovery", () => {
  it("uses the ESLint working directory when no root setting exists", () => {
    expect(getRootDirs({ cwd: fixture, settings: {} })).toEqual([fixture]);
  });

  it("finds only visible application directories", () => {
    expect(roots(`${fixture}/apps/*/web`)).toEqual(
      ["admin", "auth", "portfolio", "studio"].map((app) =>
        join(fixture, "apps", app, "web"),
      ),
    );
  });

  it("supports brace globs, arrays, and Windows separators", () => {
    const admin = join(fixture, "apps", "admin", "web");
    const auth = join(fixture, "apps", "auth", "web");
    expect(roots(`${fixture}/apps/{admin,auth}/web`)).toEqual([admin, auth]);
    expect(roots([admin.replaceAll("/", "\\"), auth, null, 42])).toEqual([
      admin,
      auth,
    ]);
  });

  it("does not match missing roots or ordinary files", () => {
    expect(roots(`${fixture}/missing/*`)).toEqual([]);
    expect(roots(`${fixture}/apps/file`)).toEqual([]);
  });

  it("preserves relative roots for relative patterns", () => {
    const pattern = relative(process.cwd(), `${fixture}/apps/auth/web`);
    expect(roots(pattern)).toEqual([pattern]);
  });

  it("handles deeply nested attacker patterns without stack exhaustion", () => {
    // Isolate the regression so an accidental unbounded parser cannot hang Vitest.
    const script = `
      const { getRootDirs } = require(process.argv[1]);
      for (const [open, close] of [['{', '}'], ['(', ')']]) {
        const pattern = open.repeat(3000) + 'a,b' + close.repeat(3000);
        const result = getRootDirs({cwd: process.argv[2], settings: {next: {rootDir: pattern}}});
        if (result.length) throw new Error('Unexpected directory match');
      }
    `;
    expect(() =>
      execFileSync(process.execPath, ["-e", script, pluginPath, fixture], {
        cwd: fixture,
        timeout: 30000,
        stdio: "pipe",
      }),
    ).not.toThrow();
  }, 35000);
});
