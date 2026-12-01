import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("@/components/spreadsheet/lab", () => ({ SpreadsheetLab: () => null }));
import SpreadsheetLabPage from "./page";

afterEach(() => vi.unstubAllEnvs());

describe("spreadsheet evaluation boundary", () => {
  it("is unavailable in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => SpreadsheetLabPage()).toThrow("NOT_FOUND");
  });
  it("is available during local development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(SpreadsheetLabPage()).toBeTruthy();
  });
});
