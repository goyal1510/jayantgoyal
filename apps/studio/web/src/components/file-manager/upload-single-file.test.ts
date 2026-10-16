import { afterEach, expect, it, vi } from "vitest";
import { uploadSingleFile } from "./upload-single-file";
afterEach(() => vi.unstubAllGlobals());
const file = new File(["note"], "note.txt", { type: "text/plain" });
const saved = {
  id: "file-id",
  path: "/Scratchpad/note (1).txt",
  name: "note (1).txt",
};
it("returns the completed file reference and preserves existing files when uploading from a card", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        uploadUrl: "https://storage.example/upload",
        uploadData: { filePath: saved.path },
      }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 200 }))
    .mockResolvedValueOnce(Response.json({ success: true, file: saved }));
  vi.stubGlobal("fetch", fetch);
  await expect(
    uploadSingleFile(file, "/Scratchpad/", false, true),
  ).resolves.toEqual({ success: true, file: saved });
  expect(JSON.parse(fetch.mock.calls[0]![1].body)).toEqual({
    fileName: "note.txt",
    fileSize: 4,
    mimeType: "text/plain",
    directoryPath: "/Scratchpad/",
    overwrite: false,
    rename: true,
  });
  expect(fetch.mock.calls[1]).toEqual([
    "https://storage.example/upload",
    { method: "PUT", headers: { "Content-Type": "text/plain" }, body: file },
  ]);
  expect(JSON.parse(fetch.mock.calls[2]![1].body)).toEqual({
    filePath: saved.path,
  });
});
it("does not report an attachment when upload completion fails", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        uploadUrl: "https://storage.example/upload",
        uploadData: {},
      }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 200 }))
    .mockResolvedValueOnce(
      Response.json({ error: "Unable to complete" }, { status: 500 }),
    );
  vi.stubGlobal("fetch", fetch);
  await expect(
    uploadSingleFile(file, "/Scratchpad/", false, true),
  ).resolves.toEqual({ success: false, error: "Unable to complete" });
});
it("stops before uploading bytes if the signed request fails", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: "Not allowed" }, { status: 403 }),
    );
  vi.stubGlobal("fetch", fetch);
  await expect(
    uploadSingleFile(file, "/Scratchpad/", false, true),
  ).resolves.toEqual({ success: false, error: "Not allowed" });
  expect(fetch).toHaveBeenCalledTimes(1);
});
