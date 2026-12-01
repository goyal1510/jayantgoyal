import { describe, expect, it } from "vitest";
import { parseAccessChange } from "./access-control";

const role = {
  kind: "role",
  action: "save",
  key: "studio.reader",
  name: "Reader",
  description: "Read files",
  product: "studio",
  capabilities: ["studio.files.read"],
  revision: null,
};
const rule = {
  kind: "rule",
  action: "save",
  id: null,
  name: "MFA",
  capability: "studio.files.read",
  condition: "require_mfa",
  start: null,
  end: null,
  enabled: true,
  revision: null,
};
describe("access-control payloads", () => {
  it("accepts custom roles and deduplicates permissions", () => {
    expect(
      parseAccessChange({
        ...role,
        capabilities: ["studio.files.read", "studio.files.read"],
      }),
    ).toEqual(role);
  });
  it.each([
    { ...role, key: "admin.reader" },
    { ...role, key: "studioXreader" },
    { ...role, key: "studio.reader'; drop table iam.roles" },
    { ...role, capabilities: ["admin.access.manage"] },
    { ...role, capabilities: ["arbitrary sql"] },
    { ...role, revision: undefined },
    { ...role, name: "  " },
    { ...role, product: "auth" },
    { ...role, description: "x".repeat(501) },
  ])("rejects invalid role %#", (input) =>
    expect(parseAccessChange(input)).toBeNull(),
  );
  it("accepts MFA and bounded UTC hour rules", () => {
    expect(parseAccessChange(rule)).toEqual(rule);
    expect(
      parseAccessChange({ ...rule, condition: "utc_hours", start: 0, end: 24 }),
    ).not.toBeNull();
  });
  it.each([
    { ...rule, capability: "admin.access.manage" },
    { ...rule, capability: "admin.console.enter" },
    { ...rule, condition: "sql" },
    { ...rule, id: "not-a-uuid" },
    { ...rule, revision: "stale" },
    { ...rule, enabled: "true" },
    { ...rule, condition: "utc_hours", start: 18, end: 9 },
    { ...rule, condition: "utc_hours", start: 9, end: 9 },
    { ...rule, condition: "utc_hours", start: -1, end: 24 },
    { ...rule, condition: "utc_hours", start: 0, end: 25 },
    { ...rule, condition: "utc_hours", start: 1.5, end: 3 },
    { ...rule, start: 9 },
  ])("rejects invalid attribute rule %#", (input) =>
    expect(parseAccessChange(input)).toBeNull(),
  );
  it("requires a revision for destructive changes", () => {
    expect(
      parseAccessChange({
        kind: "role",
        action: "delete",
        key: role.key,
        revision: null,
      }),
    ).toBeNull();
    expect(
      parseAccessChange({
        kind: "role",
        action: "delete",
        key: role.key,
        revision: "loaded",
      }),
    ).not.toBeNull();
  });
});
