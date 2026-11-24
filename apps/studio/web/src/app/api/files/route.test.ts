import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  user: vi.fn(),
  query: vi.fn(),
}));
vi.mock("@/lib/file-manager/data", () => ({ queryData: mocks.query }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser: mocks.user } }),
}));
vi.mock("@/lib/file-manager/database", () => ({
  listDirectory: mocks.list,
  createDirectoryPath: mocks.create,
}));
import { GET } from "./route";
import {
  DirectoryOperationError,
  normalizeDirectoryPath,
} from "@/lib/file-manager/directory-errors";
const request = (path = "/") =>
  new NextRequest(
    `http://localhost/api/files?path=${encodeURIComponent(path)}`,
  );
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({
    data: { user: { id: "owner" } },
    error: null,
  });
  mocks.list.mockResolvedValue([]);
  mocks.create.mockResolvedValue("root");
});
it("initializes only a genuinely missing root", async () => {
  mocks.list.mockRejectedValueOnce(
    new DirectoryOperationError("P0002", "Missing"),
  );
  const response = await GET(request());
  expect(response.status).toBe(200);
  expect(mocks.create).toHaveBeenCalledWith(expect.anything(), "owner", "/");
  expect(mocks.list).toHaveBeenCalledTimes(2);
});
it("does not try creation for permission failures", async () => {
  mocks.list.mockRejectedValue(new DirectoryOperationError("42501", "Denied"));
  expect((await GET(request())).status).toBe(403);
  expect(mocks.create).not.toHaveBeenCalled();
});
it("does not turn database setup errors into missing folders", async () => {
  mocks.list.mockRejectedValue(
    new DirectoryOperationError("P0001", "Unknown file type directory"),
  );
  expect((await GET(request())).status).toBe(500);
  expect(mocks.create).not.toHaveBeenCalled();
});
it("does not create missing nested folders during a read", async () => {
  mocks.list.mockRejectedValue(new DirectoryOperationError("P0002", "Missing"));
  expect((await GET(request("/nested/"))).status).toBe(404);
  expect(mocks.create).not.toHaveBeenCalled();
});
it("rejects unauthorized callers before directory access", async () => {
  mocks.user.mockResolvedValue({
    data: { user: null },
    error: new Error("No session"),
  });
  expect((await GET(request())).status).toBe(401);
  expect(mocks.list).not.toHaveBeenCalled();
});
it("lists only recent owned files without caching or initializing a directory", async () => {
  const req = new NextRequest("http://localhost/api/files?recent=1");
  const files = [{ id: "file-1", file_name: "draft.txt" }];
  mocks.query.mockResolvedValue({ data: files, error: null });
  const response = await GET(req);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(await response.json()).toEqual({ files });
  expect(mocks.query).toHaveBeenCalledWith(
    expect.anything(),
    "studio.file_entries",
    expect.objectContaining({
      limit: 30,
      filters: [
        ["user_id", "eq", "owner"],
        ["is_deleted", "eq", false],
        ["is_directory", "eq", false],
      ],
    }),
  );
  expect(mocks.create).not.toHaveBeenCalled();
  mocks.user.mockResolvedValue({
    data: { user: null },
    error: new Error("No session"),
  });
  expect((await GET(req)).status).toBe(401);
  expect(mocks.query).toHaveBeenCalledTimes(1);
});
it("rejects traversal and malformed paths", () => {
  for (const path of ["/../", "/a/./", "relative", "/a//b/", "/a\\b/"])
    expect(() => normalizeDirectoryPath(path)).toThrow();
  expect(normalizeDirectoryPath("/documents")).toBe("/documents/");
});

it("lists owned trash without caching or initializing folders", async () => {
  mocks.query.mockResolvedValue({ data: [], error: null });
  const response = await GET(
    new NextRequest("http://localhost/api/files?trash=1"),
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(mocks.query).toHaveBeenCalledWith(
    expect.anything(),
    "studio.file_entries",
    expect.objectContaining({
      filters: [
        ["user_id", "eq", "owner"],
        ["is_deleted", "eq", true],
      ],
    }),
  );
  expect(mocks.create).not.toHaveBeenCalled();
});

it("scopes deleted folder browsing to the owned deleted parent", async () => {
  mocks.query
    .mockResolvedValueOnce({ data: { id: "deleted-folder" }, error: null })
    .mockResolvedValueOnce({ data: [], error: null });
  expect(
    (
      await GET(
        new NextRequest("http://localhost/api/files?trash=1&path=%2Fnotes%2F"),
      )
    ).status,
  ).toBe(200);
  expect(mocks.query).toHaveBeenNthCalledWith(
    1,
    expect.anything(),
    "studio.file_entries",
    expect.objectContaining({
      filters: [
        ["user_id", "eq", "owner"],
        ["is_deleted", "eq", true],
        ["is_directory", "eq", true],
        ["file_path", "eq", "/notes/"],
      ],
    }),
  );
  expect(mocks.query).toHaveBeenNthCalledWith(
    2,
    expect.anything(),
    "studio.file_entries",
    expect.objectContaining({
      filters: [
        ["user_id", "eq", "owner"],
        ["is_deleted", "eq", true],
        ["parent_id", "eq", "deleted-folder"],
      ],
    }),
  );
});

it("does not fall back to root when a deleted folder is missing", async () => {
  mocks.query.mockResolvedValueOnce({ data: null, error: null });
  expect(
    (
      await GET(
        new NextRequest(
          "http://localhost/api/files?trash=1&path=%2Fmissing%2F",
        ),
      )
    ).status,
  ).toBe(404);
  expect(mocks.query).toHaveBeenCalledTimes(1);
});

it("rejects inherited property names as trash sort columns", async () => {
  const response = await GET(
    new NextRequest("http://localhost/api/files?trash=1&sort=constructor"),
  );
  expect(response.status).toBe(400);
  expect(mocks.query).not.toHaveBeenCalled();
});
