import { authorizeAdminCapability } from "@/lib/access";
import { policyReleases } from "@/lib/policy-releases";
export async function GET() {
  const auth = await authorizeAdminCapability("admin.policies.manage");
  if (!auth.authorized)
    return Response.json({ error: auth.error }, { status: auth.status });
  const result = await policyReleases(auth.supabase);
  return Response.json(
    result.error ? { error: "Unable to load policies" } : result.data,
    {
      status: result.error ? 503 : 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const auth = await authorizeAdminCapability("admin.policies.manage");
  if (!auth.authorized)
    return Response.json({ error: auth.error }, { status: auth.status });
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const result = await policyReleases(auth.supabase, body);
  return Response.json(
    result.error
      ? {
          error:
            "Unable to save this release. Check the fields and use a unique version.",
        }
      : result.data,
    {
      status: result.error
        ? 400
        : result.data && "conflict" in result.data
          ? 409
          : 200,
    },
  );
}
