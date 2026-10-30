import { retiredFunctions } from "./database/retired-functions.ts";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** App SQL goes through Drizzle; Supabase clients remain for managed platform APIs. */
function check(directory) {
  const errors = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) errors.push(...check(path));
    else if (/\.[cm]?[jt]sx?$/.test(path) && !path.includes(".test.")) {
      const text = readFileSync(path, "utf8");
      if (
        retiredFunctions.some((name) =>
          new RegExp("\\b" + name.replace(".", "\\.") + "\\s*\\(").test(text),
        )
      )
        errors.push(path);
      if (/\.\s*(?:schema|rpc)\s*\(/.test(text)) errors.push(path);
    }
  }
  return errors;
}
const errors = ["admin", "auth", "portfolio", "studio"].flatMap((app) =>
  check(`apps/${app}/web/src`),
);
errors.push(...check("packages/web/auth/src"));
if (errors.length) {
  console.error(
    "Application SQL must use the server-only Drizzle boundary:",
    ...errors,
  );
  process.exitCode = 1;
} else
  console.log(
    "Database transport clean: no application Supabase Data API calls or custom application SQL function calls.",
  );
