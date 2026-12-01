import { NextResponse } from "next/server";
import { authorizeAdminCapability } from "@/lib/access";
import { isUserId, parseOverrideChange } from "@/lib/user-permissions";
import {
  readUserPermissions,
  saveUserPermissions,
} from "@/lib/user-permissions.server";
const headers = { "Cache-Control": "private, no-store" };
export async function GET(request: Request) {
  const access = await authorizeAdminCapability("admin.access.read");
  if (!access.authorized)
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  const target = new URL(request.url).searchParams.get("user");
  if (!isUserId(target))
    return NextResponse.json(
      { error: "Choose a valid user." },
      { status: 400 },
    );
  const result = await readUserPermissions(access.supabase, target);
  if (result.error)
    return NextResponse.json(
      { error: "Could not load user permissions." },
      { status: result.error.code === "42501" ? 403 : 503 },
    );
  return NextResponse.json(result.data, { headers });
}
export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  const access = await authorizeAdminCapability("admin.access.manage");
  if (!access.authorized)
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  const input = parseOverrideChange(await request.json().catch(() => null));
  if (!input)
    return NextResponse.json(
      { error: "Check the permission changes." },
      { status: 400 },
    );
  const result = await saveUserPermissions(access.supabase, input);
  if (result.error) {
    const code = result.error.code;
    return NextResponse.json(
      {
        error:
          code === "40001"
            ? "Permissions changed. Refresh before saving."
            : code === "42501"
              ? "You cannot change this user's permissions."
              : code === "22023"
                ? "A permission is unavailable."
                : "Permissions could not be saved.",
      },
      {
        status:
          code === "40001"
            ? 409
            : code === "42501"
              ? 403
              : code === "22023"
                ? 400
                : 503,
      },
    );
  }
  return NextResponse.json(
    { ...result.data, message: "User permissions saved." },
    { headers },
  );
}
