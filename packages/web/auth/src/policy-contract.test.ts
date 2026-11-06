import { describe, it, expect } from "vitest";
import { currentPolicyReleases, type PolicyRelease } from "./policy-contract";
const row = (
  id: string,
  overrides: Partial<PolicyRelease> = {},
): PolicyRelease => ({
  id,
  product_key: "auth",
  policy_key: "terms",
  version: id,
  title: "Terms",
  summary: "Summary",
  content: "## Terms",
  effective_at: "2026-01-01T00:00:00Z",
  published_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
  is_required: true,
  retired_at: null,
  ...overrides,
});
describe("policy release selection", () => {
  it("ignores draft, future and retired releases while keeping product scope", () => {
    const rows = [
      row("suite"),
      row("draft", { published_at: null }),
      row("future", { effective_at: "2028-01-01T00:00:00Z" }),
      row("retired", { retired_at: "2026-02-01T00:00:00Z" }),
      row("admin", { product_key: "admin" }),
      row("studio", { product_key: "studio" }),
    ];
    expect(
      currentPolicyReleases(rows, "studio", Date.parse("2026-11-06")).map(
        (r) => r.id,
      ),
    ).toEqual(["suite", "studio"]);
  });
  it("selects the latest effective version independently for each document", () => {
    expect(
      currentPolicyReleases(
        [
          row("old"),
          row("new", { effective_at: "2026-06-01T00:00:00Z" }),
          row("privacy", { policy_key: "privacy" }),
        ],
        "auth",
        Date.parse("2026-11-06"),
      ).map((r) => r.id),
    ).toEqual(["privacy", "new"]);
  });
});
