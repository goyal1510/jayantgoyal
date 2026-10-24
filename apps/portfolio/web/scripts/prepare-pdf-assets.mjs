import { cp, mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const source = dirname(require.resolve("pdfjs-dist/package.json"));
const { version } = JSON.parse(
  await readFile(join(source, "package.json"), "utf8"),
);
const destination = new URL(`../public/pdfjs/${version}/`, import.meta.url);

// Serve the worker and supporting assets from the same installed PDF.js version.
// Both development and production prepare these files without a third-party CDN.
await mkdir(destination, { recursive: true });
await cp(
  join(source, "legacy/build/pdf.worker.min.mjs"),
  new URL("pdf.worker.min.mjs", destination),
  { force: false },
);
for (const directory of ["cmaps", "standard_fonts", "wasm"]) {
  await cp(join(source, directory), new URL(directory, destination), {
    recursive: true,
    force: false,
  });
}
