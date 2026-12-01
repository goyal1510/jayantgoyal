import { changeAdminAccess } from "@jayantgoyal/web-auth/access-data";
import { backendQueryData } from "@jayantgoyal/web-auth/data";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

import { createSupabaseServiceRoleClient } from "@jayantgoyal/web-auth/service-role";
import { ADMIN_CAPABILITIES, authorizeAdminCapability } from "@/lib/access";
import type { AdminRoleKey } from "@/lib/types";
import { readAssignableRoles, readUserAccess } from "@/lib/user-access.server";
import { emptyProductAccess } from "@/lib/user-access";

interface ProfileRow {
  user_id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  avatar_mode: "provider" | "upload" | "initials";
  avatar_provider: string | null;
  avatar_storage_path: string | null;
  avatar_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

const ADMIN_ROLES: readonly AdminRoleKey[] = [
  "admin.viewer",
  "admin.full_access",
];

function isAdminRole(value: unknown): value is AdminRoleKey {
  return ADMIN_ROLES.includes(value as AdminRoleKey);
}

async function parseAssignment(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    user_id?: unknown;
    role?: unknown;
  } | null;

  if (typeof body?.user_id !== "string" || !isAdminRole(body.role)) {
    return null;
  }

  return { userId: body.user_id, role: body.role };
}

async function saveAssignment({
  actorUserId,
  targetUserId,
  role,
}: {
  actorUserId: string;
  targetUserId: string;
  role: AdminRoleKey;
}) {
  if (actorUserId === targetUserId) {
    return { error: "You cannot change your own Admin access.", status: 409 };
  }

  const { error } = await changeAdminAccess(
    await createSupabaseServerClient(),
    "grant",
    {
      p_actor_user_id: actorUserId,
      p_target_user_id: targetUserId,
      p_role_key: role,
    },
  );
  if (error) return { error: error.message, status: 500 };

  return { error: null, status: 200 };
}

export async function GET() {
  const access = await authorizeAdminCapability(ADMIN_CAPABILITIES.usersRead);
  if (!access.authorized) {
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  }

  const adminClient = createSupabaseServiceRoleClient();
  const [profilesResult, productAccessResult, authUsersResult, rolesResult] =
    await Promise.all([
      backendQueryData(access.supabase, "iam.profiles", {
        select: "*",
        order: [["created_at", false]],
      }),
      readUserAccess(access.supabase),
      adminClient.auth.admin.listUsers({ perPage: 1000 }),
      readAssignableRoles(access.supabase),
    ]);

  const queryError =
    profilesResult.error ??
    productAccessResult.error ??
    authUsersResult.error ??
    rolesResult.error;
  if (queryError) {
    return NextResponse.json({ error: queryError.message }, { status: 500 });
  }

  const emailByUser = new Map(
    authUsersResult.data.users
      .filter((user) => Boolean(user.email))
      .map((user) => [user.id, user.email!]),
  );
  const accessRows = productAccessResult.data ?? [];
  const adminRows = accessRows.filter(
    (row) => row.product_key === "admin" && row.active,
  );
  const roleByUser = new Map(
    adminRows.map((row) => [row.user_id, row.roles.find(isAdminRole) ?? null]),
  );
  const activeAdminUsers = new Set(adminRows.map((row) => row.user_id));

  if (
    (productAccessResult.data?.length ?? 0) > 10000 ||
    authUsersResult.data.users.length >= 1000
  )
    return NextResponse.json(
      {
        error:
          "The user directory exceeds the supported limit. Contact an operator to load the complete directory.",
      },
      { status: 503 },
    );
  const profiles = (profilesResult.data as ProfileRow[]).map((profile) => ({
    ...profile,
    email: emailByUser.get(profile.user_id) ?? "Unknown",
    product_access: Object.fromEntries(
      (["admin", "studio"] as const).map((product) => {
        const row = accessRows.find(
          (item) =>
            item.user_id === profile.user_id && item.product_key === product,
        );
        return [
          product,
          row
            ? {
                status: row.status,
                active: row.active,
                roles: row.roles,
                revision: row.revision,
              }
            : emptyProductAccess(),
        ];
      }),
    ),
    auth_access: accessRows.some(
      (item) =>
        item.user_id === profile.user_id &&
        item.product_key === "auth" &&
        item.active,
    ),
    admin_role: activeAdminUsers.has(profile.user_id)
      ? (roleByUser.get(profile.user_id) ?? null)
      : null,
  }));
  const availableUsers = authUsersResult.data.users
    .filter(
      (user) =>
        Boolean(user.email) &&
        (!activeAdminUsers.has(user.id) || !roleByUser.has(user.id)),
    )
    .map((user) => ({
      id: user.id,
      email: user.email!,
      created_at: user.created_at,
    }));

  return NextResponse.json(
    { profiles, availableUsers, role_options: rolesResult.data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const access = await authorizeAdminCapability(ADMIN_CAPABILITIES.usersCreate);
  if (!access.authorized) {
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  }

  const assignment = await parseAssignment(request);
  if (!assignment) {
    return NextResponse.json(
      { error: "A user and valid Admin role are required." },
      { status: 400 },
    );
  }

  const result = await saveAssignment({
    actorUserId: access.user.id,
    targetUserId: assignment.userId,
    role: assignment.role,
  });
  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({
    success: true,
    message: "Admin access assigned.",
  });
}

export async function PATCH(request: Request) {
  const access = await authorizeAdminCapability(ADMIN_CAPABILITIES.usersUpdate);
  if (!access.authorized) {
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  }

  const assignment = await parseAssignment(request);
  if (!assignment) {
    return NextResponse.json(
      { error: "A user and valid Admin role are required." },
      { status: 400 },
    );
  }

  const result = await saveAssignment({
    actorUserId: access.user.id,
    targetUserId: assignment.userId,
    role: assignment.role,
  });
  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({ success: true, message: "Admin access updated." });
}

export async function DELETE(request: Request) {
  const access = await authorizeAdminCapability(ADMIN_CAPABILITIES.usersDelete);
  if (!access.authorized) {
    return NextResponse.json(
      { error: access.error },
      { status: access.status },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    user_id?: unknown;
  } | null;
  if (typeof body?.user_id !== "string") {
    return NextResponse.json({ error: "A user is required." }, { status: 400 });
  }
  if (body.user_id === access.user.id) {
    return NextResponse.json(
      { error: "You cannot remove your own Admin access." },
      { status: 409 },
    );
  }

  const { error } = await changeAdminAccess(
    await createSupabaseServerClient(),
    "revoke",
    {
      p_actor_user_id: access.user.id,
      p_target_user_id: body.user_id,
    },
  );
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, message: "Admin access removed." });
}
