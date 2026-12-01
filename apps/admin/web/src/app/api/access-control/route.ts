import { NextResponse } from "next/server";
import { authorizeAdminCapability } from "@/lib/access";
import { parseAccessChange } from "@/lib/access-control";
import {
  changeAccessControl,
  readAccessCatalog,
} from "@/lib/access-control.server";

export async function GET() {
  const access = await authorizeAdminCapability("admin.access.read");
  if (!access.authorized)
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  const result = await readAccessCatalog(access.supabase);
  if (result.error)
    return NextResponse.json(
      { error: "Could not load access control." },
      { status: 503 },
    );
  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  const access = await authorizeAdminCapability("admin.access.manage");
  if (!access.authorized)
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  const input = parseAccessChange(await request.json().catch(() => null));
  if (!input)
    return NextResponse.json(
      { error: "Check the role or policy fields." },
      { status: 400 },
    );
  const result = await changeAccessControl(access.supabase, input);
  if (result.error) {
    const code = result.error.code;
    const status =
      code === "40001"
        ? 409
        : code === "42501"
          ? 403
          : code === "23503"
            ? 409
            : code === "23505"
              ? 409
              : code === "22023" || code === "23514" || code === "P0002"
                ? 400
                : 503;
    const error =
      code === "40001"
        ? "This item changed. Refresh before editing."
        : code === "23503"
          ? "Remove role assignments before deleting this role."
          : status === 403
            ? "This role is protected or you do not have permission."
            : status === 400
              ? "This role, capability, or policy is unavailable."
              : "Could not save access control. Refresh and try again.";
    return NextResponse.json({ error }, { status });
  }
  return NextResponse.json(
    { message: "Access control saved.", ...result.data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
