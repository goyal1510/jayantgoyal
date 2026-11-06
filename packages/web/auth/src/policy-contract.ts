/** Public, immutable release snapshot; anonymous cookie choice is a separate contract. */
export interface PolicyRelease {
  id: string;
  product_key: string;
  policy_key: string;
  version: string;
  title: string;
  summary: string;
  content: string;
  effective_at: string;
  published_at: string | null;
  is_required: boolean;
  retired_at: string | null;
  created_at: string;
}
export const POLICY_KEYS = ["terms", "privacy", "cookies"] as const;
export type PolicyKey = (typeof POLICY_KEYS)[number];

/** Auth owns suite-wide policies; product-specific releases supplement them. */
export function currentPolicyReleases(
  rows: PolicyRelease[],
  product: string,
  now = Date.now(),
) {
  const current = new Map<string, PolicyRelease>();
  for (const row of rows) {
    if (row.product_key !== "auth" && row.product_key !== product) continue;
    if (
      !row.published_at ||
      Date.parse(row.published_at) > now ||
      Date.parse(row.effective_at) > now ||
      (row.retired_at && Date.parse(row.retired_at) <= now)
    )
      continue;
    const key = `${row.product_key}:${row.policy_key}`;
    const previous = current.get(key);
    if (
      !previous ||
      Date.parse(row.effective_at) > Date.parse(previous.effective_at) ||
      (row.effective_at === previous.effective_at &&
        row.created_at > previous.created_at)
    )
      current.set(key, row);
  }
  return [...current.values()].sort((a, b) =>
    `${a.product_key}:${a.policy_key}`.localeCompare(
      `${b.product_key}:${b.policy_key}`,
    ),
  );
}
