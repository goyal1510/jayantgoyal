import { describe, expect, it } from "vitest";
import {
  parseOverrideChange,
  permissionOutcome,
  type UserPermissionRow,
} from "./user-permissions";
const input = {
  user_id: "00000000-0000-4000-8000-000000000001",
  revision: "a".repeat(64),
  changes: [{ key: "studio.files.read", effect: "deny" }],
};
it("accepts each explicit state and rejects duplicate permissions", () => {
  for (const effect of ["inherit", "allow", "deny"])
    expect(
      parseOverrideChange({
        ...input,
        changes: [{ ...input.changes[0], effect }],
      }),
    ).not.toBeNull();
  expect(
    parseOverrideChange({
      ...input,
      changes: [input.changes[0], input.changes[0]],
    }),
  ).toBeNull();
});
it.each([
  null,
  { ...input, revision: null },
  { ...input, user_id: "forged" },
  { ...input, changes: [] },
  { ...input, changes: [{ key: "admin.access.manage", effect: "allow" }] },
  { ...input, changes: [{ key: "admin.console.enter", effect: "deny" }] },
  { ...input, changes: [{ key: "studio.files.read", effect: "invalid" }] },
])("rejects invalid or protected override %#", (value) =>
  expect(parseOverrideChange(value)).toBeNull(),
);
describe("matrix permission projection", () => {
  const row = {
    admitted: true,
    role_sources: ["studio.member"],
    time_allowed: true,
    requires_mfa: false,
  } as UserPermissionRow;
  it("distinguishes inherited access, explicit denial, and extra allowance", () => {
    expect(permissionOutcome(row, "inherit")).toBe("Allowed");
    expect(permissionOutcome(row, "deny")).toBe("Denied");
    expect(permissionOutcome({ ...row, role_sources: [] }, "inherit")).toBe(
      "Denied",
    );
    expect(permissionOutcome({ ...row, role_sources: [] }, "allow")).toBe(
      "Allowed",
    );
  });
  it("does not imply bypassing product membership or attribute policies", () => {
    expect(permissionOutcome({ ...row, admitted: false }, "allow")).toBe(
      "Product access inactive",
    );
    expect(permissionOutcome({ ...row, time_allowed: false }, "allow")).toBe(
      "Outside allowed hours",
    );
    expect(permissionOutcome({ ...row, requires_mfa: true }, "allow")).toBe(
      "Allowed with MFA",
    );
  });
});
