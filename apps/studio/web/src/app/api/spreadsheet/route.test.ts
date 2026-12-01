import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { MAX_DOCUMENT_BYTES } from "@/lib/spreadsheet/document";
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  read: vi.fn(),
  commit: vi.fn(),
  folder: vi.fn(),
  upload: vi.fn(),
  download: vi.fn(),
  remove: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: mocks.user },
    storage: {
      from: () => ({
        upload: mocks.upload,
        download: mocks.download,
        remove: mocks.remove,
      }),
    },
  }),
}));
vi.mock("@/lib/spreadsheet/server/repository", () => ({
  readSpreadsheets: mocks.read,
  commitSpreadsheet: mocks.commit,
}));
vi.mock("@/lib/file-manager/database", () => ({
  createDirectoryPath: mocks.folder,
}));
import { GET, POST } from "./route";
const id = "11111111-1111-4111-8111-111111111111";
const owner = "22222222-2222-4222-8222-222222222222";
const document = {
  format: "studio-spreadsheet",
  version: 1,
  activeWorkbookId: "book",
  workbooks: [
    {
      engine: "univer",
      engineVersion: "1.6.2",
      schemaVersion: 1,
      data: {
        id: "book",
        sheetOrder: ["sheet"],
        sheets: { sheet: { name: "Sheet 1", cellData: {} } },
      },
    },
  ],
};
const file = {
  id,
  name: "Budget",
  revision: "2026-12-01T12:00:00.123456Z",
  storagePath: `${owner}/spreadsheets/old.json`,
};
const post = (body: unknown, origin = "http://localhost") =>
  new NextRequest("http://localhost/api/spreadsheet", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const save = () => ({ id, name: "Budget", revision: null, document });
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({ data: { user: { id: owner } }, error: null });
  mocks.read.mockResolvedValue({ data: [], error: null });
  mocks.commit.mockResolvedValue({ data: file, error: null });
  mocks.folder.mockResolvedValue("33333333-3333-4333-8333-333333333333");
  mocks.upload.mockResolvedValue({ data: {}, error: null });
  mocks.remove.mockResolvedValue({ data: [], error: null });
  mocks.download.mockResolvedValue({
    data: new Blob([JSON.stringify(document)]),
    error: null,
  });
});
it("rejects unauthenticated requests before storage or database access", async () => {
  mocks.user.mockResolvedValue({
    data: { user: null },
    error: new Error("No session"),
  });
  expect(
    (await GET(new NextRequest("http://localhost/api/spreadsheet"))).status,
  ).toBe(401);
  expect((await POST(post(save()))).status).toBe(401);
  expect(mocks.read).not.toHaveBeenCalled();
  expect(mocks.upload).not.toHaveBeenCalled();
});
it("rejects cross-origin mutations", async () => {
  expect((await POST(post(save(), "https://elsewhere.example"))).status).toBe(
    403,
  );
  expect(mocks.user).not.toHaveBeenCalled();
});
it("does not download an inaccessible workbook", async () => {
  expect(
    (await GET(new NextRequest(`http://localhost/api/spreadsheet?id=${id}`)))
      .status,
  ).toBe(404);
  expect(mocks.download).not.toHaveBeenCalled();
});
it("rejects oversized and malformed documents before uploading", async () => {
  expect((await POST(post({ ...save(), document: {} }))).status).toBe(400);
  expect(
    (
      await POST(
        post({ ...save(), padding: "x".repeat(MAX_DOCUMENT_BYTES + 1024) }),
      )
    ).status,
  ).toBe(413);
  expect(mocks.upload).not.toHaveBeenCalled();
});
it("saves a private immutable object and returns only public file metadata", async () => {
  const response = await POST(post(save()));
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(await response.json()).toEqual({
    file: { id, name: "Budget", revision: file.revision },
  });
  expect(mocks.upload).toHaveBeenCalledWith(
    expect.stringMatching(new RegExp(`^${owner}/spreadsheets/`)),
    expect.any(Uint8Array),
    expect.objectContaining({ upsert: false }),
  );
  expect(mocks.commit).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ id, revision: null }),
  );
});
it("keeps the previous object when a save loses a revision race", async () => {
  mocks.read.mockResolvedValue({ data: [file], error: null });
  mocks.commit.mockResolvedValue({ data: null, error: { code: "40001" } });
  expect(
    (await POST(post({ ...save(), revision: file.revision }))).status,
  ).toBe(409);
  const removed: string[] = mocks.remove.mock.calls[0]![0];
  expect(removed).toHaveLength(1);
  expect(removed).not.toContain(file.storagePath);
});
it("removes the old revision only after the new database pointer commits", async () => {
  mocks.read.mockResolvedValue({ data: [file], error: null });
  expect(
    (await POST(post({ ...save(), revision: file.revision }))).status,
  ).toBe(200);
  expect(mocks.remove).toHaveBeenCalledWith([file.storagePath]);
  expect(mocks.commit.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.remove.mock.invocationCallOrder[0]!,
  );
});
it("retries a download when a concurrent save replaced its object", async () => {
  const latest = {
    ...file,
    storagePath: `${owner}/spreadsheets/new.json`,
    revision: "2026-12-01T12:01:00.123456Z",
  };
  mocks.read
    .mockResolvedValueOnce({ data: [file], error: null })
    .mockResolvedValueOnce({ data: [latest], error: null });
  mocks.download.mockResolvedValueOnce({
    data: null,
    error: new Error("Replaced"),
  });
  const response = await GET(
    new NextRequest(`http://localhost/api/spreadsheet?id=${id}`),
  );
  expect(response.status).toBe(200);
  expect((await response.json()).file.revision).toBe(latest.revision);
  expect(mocks.download).toHaveBeenLastCalledWith(latest.storagePath);
});
it("does not claim success when private storage is unavailable", async () => {
  mocks.upload.mockResolvedValue({
    data: null,
    error: new Error("Unavailable"),
  });
  expect((await POST(post(save()))).status).toBe(503);
  expect(mocks.commit).not.toHaveBeenCalled();
});
it("returns a recoverable JSON error for a directory failure", async () => {
  mocks.folder.mockRejectedValue(new Error("Database unavailable"));
  const response = await POST(post(save()));
  expect(response.status).toBe(503);
  expect((await response.json()).error).toContain("changes are still open");
  expect(mocks.upload).not.toHaveBeenCalled();
});
