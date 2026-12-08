import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const requireTooling = createRequire(
  new URL("../packages/tooling/eslint-config/package.json", import.meta.url),
);
const requireEslint = createRequire(requireTooling.resolve("eslint"));
const minimatchPath = requireEslint.resolve("minimatch");

describe("patched minimatch tooling compatibility", () => {
  it("supports callable CommonJS, ESM default and modern named imports", async () => {
    const commonjs = requireEslint("minimatch");
    const esm = await import(
      pathToFileURL(join(dirname(minimatchPath), "../esm/index.js")).href
    );
    expect(requireEslint("minimatch/package.json").version).toBe("11.0.10");
    for (const matcher of [
      commonjs,
      commonjs.minimatch,
      esm.default,
      esm.minimatch,
    ]) {
      expect(typeof matcher).toBe("function");
      expect(matcher("src/page.tsx", "**/*.{ts,tsx}")).toBe(true);
      expect(matcher("src/page.css", "**/*.{ts,tsx}")).toBe(false);
      expect(matcher(".config/file.js", "**/*.js", { dot: true })).toBe(true);
      expect(
        new matcher.Minimatch("**/!(*.test).js").match("src/app.test.js"),
      ).toBe(false);
      expect(matcher.defaults({ dot: true })(".config.js", "*.js")).toBe(true);
    }
    expect(commonjs.Minimatch).toBe(commonjs.minimatch.Minimatch);
    expect(esm.Minimatch).toBe(esm.default.Minimatch);
  });

  it("bounds repeated globstar-parent preprocessing in a separate process", () => {
    // A child-process deadline prevents a regression from hanging the test runner.
    const output = execFileSync(
      process.execPath,
      [
        "-e",
        `
      const { Minimatch } = require(${JSON.stringify(minimatchPath)});
      const matcher = new Minimatch('**/../'.repeat(24) + '*.js', { optimizationLevel: 2 });
      process.stdout.write(String(matcher.match('file.js')));
    `,
      ],
      {
        timeout: 5000,
        encoding: "utf8",
        cwd: fileURLToPath(new URL("..", import.meta.url)),
      },
    );
    expect(output).toMatch(/^(true|false)$/);
  });

  it("keeps untrusted prototype options from changing later cached matches", () => {
    const matcher = requireEslint("minimatch");
    const pattern = "case-sensitive-security-fixture.txt";
    const file = pattern.toUpperCase();
    expect(matcher(file, pattern)).toBe(false);
    matcher(file, pattern, JSON.parse('{"__proto__":{"nocase":true}}'));
    expect(matcher(file, pattern)).toBe(false);
  });
});
