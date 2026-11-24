import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  query: vi.fn(),
  sign: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: mocks.user },
    storage: { from: () => ({ createSignedUrl: mocks.sign }) },
  }),
}));
vi.mock("@/lib/file-manager/data", () => ({ queryData: mocks.query }));
vi.mock("@/lib/file-manager/database", () => ({ deleteFile: vi.fn() }));
vi.mock("./handlers", () => ({ handlePatchFile: vi.fn() }));
import { GET } from "./route";

const context = { params: Promise.resolve({ id: "file-id" }) };
const request = (query = "") =>
  new NextRequest(`http://localhost/api/files/file-id${query}`);
beforeEach(() => {
  vi.clearAllMocks();
  mocks.user.mockResolvedValue({
    data: { user: { id: "owner" } },
    error: null,
  });
  mocks.query.mockResolvedValue({
    data: {
      id: "file-id",
      is_directory: false,
      storage_path: "owner/file.txt",
      file_name: "file.txt",
    },
    error: null,
  });
  mocks.sign.mockResolvedValue({
    data: { signedUrl: "https://storage.example/short-lived-file" },
    error: null,
  });
});

it("keeps normal previews limited to active owned files", async () => {
  const response = await GET(request(), context);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(mocks.query).toHaveBeenCalledWith(
    expect.anything(),
    "studio.file_entries",
    expect.objectContaining({
      filters: [
        ["id", "eq", "file-id"],
        ["user_id", "eq", "owner"],
        ["is_deleted", "eq", false],
      ],
    }),
  );
  expect(mocks.sign).toHaveBeenCalledWith("owner/file.txt", 60);
});

it("explicitly previews deleted files while ignoring a supplied owner override", async () => {
  expect(
    (await GET(request("?trash=1&user_id=someone-else"), context)).status,
  ).toBe(200);
  expect(mocks.query).toHaveBeenCalledWith(
    expect.anything(),
    "studio.file_entries",
    expect.objectContaining({
      filters: [
        ["id", "eq", "file-id"],
        ["user_id", "eq", "owner"],
        ["is_deleted", "eq", true],
      ],
    }),
  );
});

it("does not sign missing or inaccessible files", async () => {
  mocks.query.mockResolvedValue({ data: null, error: null });
  expect((await GET(request("?trash=1"), context)).status).toBe(404);
  expect(mocks.sign).not.toHaveBeenCalled();
});

it("authorizes before looking up deleted files", async () => {
  mocks.user.mockResolvedValue({
    data: { user: null },
    error: new Error("No session"),
  });
  expect((await GET(request("?trash=1"), context)).status).toBe(401);
  expect(mocks.query).not.toHaveBeenCalled();
  expect(mocks.sign).not.toHaveBeenCalled();
});

it("does not return a successful preview when URL generation fails", async () => {
  mocks.sign.mockResolvedValue({ data: null, error: null });
  expect((await GET(request("?trash=1"), context)).status).toBe(500);
});
