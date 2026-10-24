import { nextJsConfig } from "@jayantgoyal/eslint-config/next-js";

/** @type {import("eslint").Linter.Config} */
export default [...nextJsConfig, { ignores: ["public/pdfjs/**"] }];
