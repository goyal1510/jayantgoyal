import { describe, expect, it } from "vitest";
import { parseProductAccessChange } from "./user-access";

const input = {
  user_id: "00000000-0000-4000-8000-000000000001",
  product: "studio",
  role: "studio.member",
  expected_revision: null,
};
describe("product access input", () => {
  it("accepts a custom product role for live catalog validation", () => {
    expect(
      parseProductAccessChange({ ...input, role: "studio.notes_reader" })?.role,
    ).toBe("studio.notes_reader");
    expect(
      parseProductAccessChange({ ...input, role: "studioXnotes_reader" }),
    ).toBeNull();
  });
  it("accepts the supported Studio assignment", () => {
    expect(parseProductAccessChange(input)).toMatchObject({
      product: "studio",
      role: "studio.member",
      revision: null,
    });
  });
  it("accepts explicit revocation and the precise loaded revision", () => {
    expect(
      parseProductAccessChange({
        ...input,
        role: null,
        expected_revision: "2026-11-30 10:00:00.123456+00",
      })?.role,
    ).toBeNull();
  });
  it.each([
    { ...input, role: "admin.full_access" },
    { ...input, product: "auth" },
    { ...input, product: "portfolio" },
    { ...input, user_id: "not-a-uuid" },
    { ...input, expected_revision: undefined },
    { ...input, role: undefined },
    { ...input, expected_revision: "x".repeat(65) },
  ])("rejects unsupported or incomplete assignment %#", (value) => {
    expect(parseProductAccessChange(value)).toBeNull();
  });
});
