import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ readFile: vi.fn(), getShell: vi.fn() }));
vi.mock("node:fs/promises", () => ({ readFile: mocks.readFile }));
vi.mock("@/lib/portfolio/editorial-server", () => ({
  getPortfolioShellData: mocks.getShell,
}));

import { GET } from "./route";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("GOOGLE_RESUME_DOCUMENT_ID", "");
  vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL", "");
  vi.stubEnv("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY", "");
  mocks.readFile.mockResolvedValue(Buffer.from("%PDF-approved-bytes"));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("approved résumé delivery", () => {
  it("downloads the stable URL even when the original URL has no rewrite query", async () => {
    const response = await GET(
      new Request("https://example.com/Jayant-Goyal-Software-Engineer.pdf"),
    );
    expect(response.headers.get("Content-Disposition")).toBe(
      'attachment; filename="Jayant-Goyal-Software-Engineer.pdf"',
    );
    expect(await response.text()).toBe("%PDF-approved-bytes");
    expect(mocks.getShell).not.toHaveBeenCalled();
  });
  it("keeps the preview inline", async () => {
    const response = await GET(new Request("https://example.com/api/resume"));
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toContain("inline;");
  });
  it("supports an explicit download query on the existing endpoint", async () => {
    const response = await GET(
      new Request("https://example.com/api/resume?download=1"),
    );
    expect(response.headers.get("Content-Disposition")).toContain(
      "attachment;",
    );
  });
  it.each(["/api/resume", "/Jayant-Goyal-Software-Engineer.pdf"])(
    "does not redirect a missing fallback back to %s",
    async (resume) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      mocks.readFile.mockRejectedValue(new Error("Missing fallback"));
      mocks.getShell.mockResolvedValue({ profile: { resume } });
      const response = await GET(new Request("https://example.com/api/resume"));
      expect(response.status).toBe(503);
      expect(response.headers.has("Location")).toBe(false);
    },
  );
});
