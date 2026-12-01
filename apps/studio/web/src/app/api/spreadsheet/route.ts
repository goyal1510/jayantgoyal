import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/http/mutation-origin";
import { createDirectoryPath } from "@/lib/file-manager/database";
import {
  MAX_DOCUMENT_BYTES,
  parseSpreadsheetDocument,
} from "@/lib/spreadsheet/document";
import {
  commitSpreadsheet,
  readSpreadsheets,
} from "@/lib/spreadsheet/server/repository";

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const failure = (error: string, status: number) =>
  NextResponse.json({ error }, { status });
const privateHeaders = { "Cache-Control": "private, no-store" };

async function readRequest(request: NextRequest) {
  const client = await createSupabaseServerClient();
  const user = await client.auth.getUser();
  if (user.error || !user.data.user)
    return failure("Sign in to open your spreadsheets.", 401);
  const id = request.nextUrl.searchParams.get("id") ?? undefined;
  if (id && !uuid.test(id)) return failure("Invalid spreadsheet.", 400);
  const result = await readSpreadsheets(client, id);
  if (result.error)
    return failure(
      "Could not load your spreadsheets.",
      result.error.code === "42501" ? 403 : 503,
    );
  if (!id)
    return NextResponse.json(
      {
        files: result.data.map(({ id, name, revision }) => ({
          id,
          name,
          revision,
        })),
      },
      { headers: privateHeaders },
    );
  let file = result.data[0];
  if (!file) return failure("Spreadsheet not found.", 404);
  let download = await client.storage
    .from("studio-files")
    .download(file.storagePath);
  if (download.error) {
    // A concurrent save may have replaced and cleaned up the immutable object after metadata was read.
    const latest = await readSpreadsheets(client, id);
    if (latest.error || !latest.data[0])
      return failure("Could not open this spreadsheet.", 503);
    file = latest.data[0];
    download = await client.storage
      .from("studio-files")
      .download(file.storagePath);
  }
  if (
    download.error ||
    !download.data ||
    download.data.size > MAX_DOCUMENT_BYTES
  )
    return failure("Could not open this spreadsheet.", 503);
  try {
    const document = parseSpreadsheetDocument(
      JSON.parse(await download.data.text()),
    );
    return NextResponse.json(
      {
        file: { id: file.id, name: file.name, revision: file.revision },
        document,
      },
      { headers: privateHeaders },
    );
  } catch {
    return failure("This spreadsheet has an unsupported format.", 422);
  }
}

/** Save native workbook contents privately, then atomically advance the database's object pointer. */
async function saveRequest(request: NextRequest) {
  if (!isSameOriginMutation(request)) return failure("Forbidden", 403);
  const client = await createSupabaseServerClient();
  const user = await client.auth.getUser();
  if (user.error || !user.data.user)
    return failure("Sign in to save your spreadsheet.", 401);
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_DOCUMENT_BYTES + 1024)
    return failure("This spreadsheet exceeds the 2 MB cloud-save limit.", 413);
  let input: {
    id: string;
    name: string;
    revision: string | null;
    document: ReturnType<typeof parseSpreadsheetDocument>;
  };
  try {
    const body = JSON.parse(text);
    if (
      !uuid.test(body.id) ||
      typeof body.name !== "string" ||
      !body.name.trim() ||
      body.name.trim().length > 120 ||
      (body.revision !== null &&
        (typeof body.revision !== "string" ||
          !Number.isFinite(Date.parse(body.revision))))
    )
      throw new Error("Invalid save request.");
    input = {
      id: body.id,
      name: body.name.trim(),
      revision: body.revision,
      document: parseSpreadsheetDocument(body.document),
    };
  } catch (error) {
    return failure(
      error instanceof Error ? error.message : "Invalid spreadsheet.",
      400,
    );
  }
  const before = await readSpreadsheets(client, input.id);
  if (before.error)
    return failure(
      "Your file access could not be verified.",
      before.error.code === "42501" ? 403 : 503,
    );
  if (input.revision && !before.data[0])
    return failure("Spreadsheet not found.", 404);
  const parentId = input.revision
    ? null
    : await createDirectoryPath(client, user.data.user.id, "/Spreadsheets/");
  const path = `${user.data.user.id}/spreadsheets/${randomUUID()}.json`;
  const serialized = JSON.stringify(input.document);
  const bytes = new TextEncoder().encode(serialized);
  const upload = await client.storage.from("studio-files").upload(path, bytes, {
    contentType: "application/json",
    upsert: false,
    cacheControl: "0",
  });
  if (upload.error)
    return failure(
      "Could not upload your spreadsheet. Your changes are still open.",
      503,
    );
  const saved = await commitSpreadsheet(client, {
    ...input,
    storagePath: path,
    bytes: bytes.byteLength,
    parentId,
  });
  if (saved.error) {
    const cleanup = await client.storage.from("studio-files").remove([path]);
    if (cleanup.error)
      console.error("Spreadsheet upload cleanup failed:", cleanup.error.name);
    return failure(
      saved.error.code === "40001" || saved.error.code === "23505"
        ? "This spreadsheet changed on another device. Reopen it before saving again."
        : "Could not save your spreadsheet. Your changes are still open.",
      saved.error.code === "40001" || saved.error.code === "23505"
        ? 409
        : saved.error.code === "42501"
          ? 403
          : 503,
    );
  }
  const oldPath = before.data[0]?.storagePath;
  if (oldPath && oldPath !== path) {
    const cleanup = await client.storage.from("studio-files").remove([oldPath]);
    if (cleanup.error)
      console.error("Previous spreadsheet cleanup failed:", cleanup.error.name);
  }
  const { id, name, revision } = saved.data;
  return NextResponse.json(
    { file: { id, name, revision } },
    { headers: privateHeaders },
  );
}

export async function GET(request: NextRequest) {
  try {
    return await readRequest(request);
  } catch {
    return failure("Could not open your spreadsheets. Please retry.", 503);
  }
}
export async function POST(request: NextRequest) {
  try {
    return await saveRequest(request);
  } catch {
    return failure(
      "Could not save your spreadsheet. Your changes are still open.",
      503,
    );
  }
}
