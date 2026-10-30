import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { validatePortfolioBlogWriteInput } from "@jayantgoyal/portfolio-contracts";
import { authorizeAndGetDataClient } from "../../portfolio/[table]/helpers";
import { getPortfolioPublicRevalidationPaths } from "@/lib/portfolio-revalidation";

export { authorizeAndGetDataClient };

const ALLOWED_TABLES = ["blog_posts"];

export function validateTable(table: string) {
  if (!ALLOWED_TABLES.includes(table)) {
    return NextResponse.json({ error: "Invalid table" }, { status: 400 });
  }
  return null;
}

export function validateBlogRequestBody(
  body: unknown,
  operation: "create" | "update",
) {
  const errors = validatePortfolioBlogWriteInput(body, operation);
  if (errors.length === 0) return null;

  return NextResponse.json(
    { error: "Invalid blog payload", fields: errors },
    { status: 400 },
  );
}

export function revalidateBlogPublicContent() {
  for (const path of getPortfolioPublicRevalidationPaths()) {
    revalidatePath(path);
  }

  revalidatePath("/blog/[slug]", "page");
}
