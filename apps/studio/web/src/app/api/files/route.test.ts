import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({ list: vi.fn(), create: vi.fn(), user: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => ({ auth: { getUser: mocks.user } }) }));
vi.mock("@/lib/file-manager/database", () => ({ listDirectory: mocks.list, createDirectoryPath: mocks.create }));
import { GET } from "./route";
import { DirectoryOperationError, normalizeDirectoryPath } from "@/lib/file-manager/directory-errors";
const request = (path = "/") => new NextRequest(`http://localhost/api/files?path=${encodeURIComponent(path)}`);
beforeEach(() => { vi.resetAllMocks(); mocks.user.mockResolvedValue({data:{user:{id:"owner"}},error:null}); mocks.list.mockResolvedValue([]); mocks.create.mockResolvedValue("root"); });
it("initializes only a genuinely missing root", async () => {
 mocks.list.mockRejectedValueOnce(new DirectoryOperationError("P0002","Missing"));
 const response=await GET(request());expect(response.status).toBe(200);expect(mocks.create).toHaveBeenCalledWith(expect.anything(),"owner","/");expect(mocks.list).toHaveBeenCalledTimes(2);
});
it("does not try creation for permission failures", async () => {
 mocks.list.mockRejectedValue(new DirectoryOperationError("42501","Denied"));
 expect((await GET(request())).status).toBe(403);expect(mocks.create).not.toHaveBeenCalled();
});
it("does not turn database setup errors into missing folders", async () => {
 mocks.list.mockRejectedValue(new DirectoryOperationError("P0001","Unknown file type directory"));
 expect((await GET(request())).status).toBe(500);expect(mocks.create).not.toHaveBeenCalled();
});
it("does not create missing nested folders during a read", async () => {
 mocks.list.mockRejectedValue(new DirectoryOperationError("P0002","Missing"));
 expect((await GET(request('/nested/'))).status).toBe(404);expect(mocks.create).not.toHaveBeenCalled();
});
it("rejects unauthorized callers before directory access", async () => {
 mocks.user.mockResolvedValue({data:{user:null},error:new Error("No session")});
 expect((await GET(request())).status).toBe(401);expect(mocks.list).not.toHaveBeenCalled();
});
it("rejects traversal and malformed paths", () => {
 for(const path of ['/../','/a/./','relative','/a//b/','/a\\b/'])expect(()=>normalizeDirectoryPath(path)).toThrow();
 expect(normalizeDirectoryPath('/documents')).toBe('/documents/');
});
