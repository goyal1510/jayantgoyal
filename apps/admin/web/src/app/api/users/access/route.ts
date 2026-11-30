import { NextResponse } from "next/server";
import { changeProductAccess } from "@jayantgoyal/web-auth/access-data";
import { ADMIN_CAPABILITIES, authorizeAdminCapability } from "@/lib/access";
import { parseProductAccessChange } from "@/lib/user-access";

/** Authorizes again inside the locked IAM transaction; body fields never identify the actor. */
export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Origin not allowed." }, { status: 403 });
  }
  const access = await authorizeAdminCapability(ADMIN_CAPABILITIES.enter);
  if (!access.authorized)
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  const input = parseProductAccessChange(
    await request.json().catch(() => null),
  );
  if (!input)
    return NextResponse.json(
      { error: "Choose a valid account, product, and role." },
      { status: 400 },
    );
  if (input.userId === access.user.id)
    return NextResponse.json(
      { error: "Another administrator must change your own access." },
      { status: 409 },
    );
  const result = await changeProductAccess(
    access.supabase,
    input.product,
    input.role ? "grant" : "revoke",
    {
      p_actor_user_id: access.user.id,
      p_target_user_id: input.userId,
      ...(input.role ? { p_role_key: input.role } : {}),
      p_expected_updated_at: input.revision,
    },
  );
  if (result.error) {
    const code = result.error.code;
    const status =
      code === "42501"
        ? 403
        : code === "40001"
          ? 409
          : code === "22023" || code === "P0002"
            ? 400
            : 503;
    const error =
      status === 409
        ? "Access changed on another device. Refresh before editing."
        : status === 403
          ? "You do not have permission to make this change."
          : status === 400
            ? "This account or role is unavailable."
            : "Access could not be saved. Please try again.";
    return NextResponse.json({ error }, { status });
  }
  return NextResponse.json(
    {
      success: true,
      message: `${input.product === "admin" ? "Admin" : "Studio"} access ${input.role ? "saved" : "revoked"}.`,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
