import { beforeEach, describe, expect, it, vi } from "vitest";
const original = vi.hoisted(() =>
  Object.assign(vi.fn(), {
    info: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
    promise: vi.fn(),
    custom: vi.fn(),
    message: vi.fn(),
    getHistory: vi.fn(),
    getToasts: vi.fn(),
  }),
);
vi.mock("sonner", () => ({ toast: original }));
import { toast } from "./notifications";

describe("notification lifecycle", () => {
  beforeEach(() => vi.clearAllMocks());
  it("gives plain messages information semantics while preserving update IDs", () => {
    toast("Ready", { id: "operation" });
    expect(original.info).toHaveBeenCalledWith("Ready", { id: "operation" });
    toast.message("Updated", { id: "operation" });
    expect(original.info).toHaveBeenLastCalledWith("Updated", {
      id: "operation",
    });
  });
  it("allows extra reading time for warnings and errors and explicit overrides", () => {
    toast.warning("Read-only");
    expect(original.warning).toHaveBeenCalledWith("Read-only", {
      duration: 6000,
    });
    toast.error("Failed");
    expect(original.error).toHaveBeenCalledWith("Failed", { duration: 7000 });
    toast.warning("Action required", { duration: Infinity, id: "persistent" });
    expect(original.warning).toHaveBeenLastCalledWith("Action required", {
      duration: Infinity,
      id: "persistent",
    });
  });
  it("retains loading, promise and dismissal semantics without adding a timeout", () => {
    toast.loading("Uploading", { id: "upload" });
    expect(original.loading).toHaveBeenCalledWith("Uploading", {
      id: "upload",
    });
    const pending = Promise.resolve("done");
    toast.promise(pending, {
      loading: "Working",
      success: "Done",
      error: "Failed",
    });
    expect(original.promise).toHaveBeenCalledWith(pending, {
      loading: "Working",
      success: "Done",
      error: "Failed",
    });
    toast.dismiss("upload");
    expect(original.dismiss).toHaveBeenCalledWith("upload");
  });
});
