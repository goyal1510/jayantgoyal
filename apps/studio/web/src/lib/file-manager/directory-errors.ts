/** Preserves database error classification without exposing internal SQL details. */
export class DirectoryOperationError extends Error {
  constructor(public readonly code: string, message: string) { super(message); }
}

/** Canonical directory paths are absolute, bounded and contain no traversal segments. */
export function normalizeDirectoryPath(input: unknown): string {
  if (typeof input !== "string" || input.length > 2048 || !input.startsWith("/") || /[\x00-\x1f\\]/.test(input)) throw new DirectoryOperationError("22023", "Invalid directory path."); // eslint-disable-line no-control-regex
  const parts = input.split("/").filter(Boolean);
  if (parts.some(part => part === "." || part === ".." || part.length > 255) || input.includes("//")) throw new DirectoryOperationError("22023", "Invalid directory path.");
  return parts.length ? `/${parts.join("/")}/` : "/";
}

export function directoryErrorResponse(error: unknown): { status: number; error: string } {
  if (error instanceof DirectoryOperationError) {
    if (error.code === "P0002") return { status: 404, error: "Directory not found." };
    if (error.code === "42501") return { status: 403, error: "You do not have permission for this file operation." };
    if (error.code === "22023") return { status: 400, error: error.message };
    if (error.code === "23505") return { status: 409, error: "A file or folder already occupies this path." };
  }
  return { status: 500, error: "Unable to access this folder. Please retry. If the problem continues, File Manager may need initialization." };
}
