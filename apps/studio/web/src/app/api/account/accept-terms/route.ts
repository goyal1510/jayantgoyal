/** Legacy clients must refresh and review the exact current release IDs. */
export async function POST() {
  return Response.json(
    {
      error:
        "Please refresh and review the current policy versions before accepting.",
    },
    { status: 409 },
  );
}
