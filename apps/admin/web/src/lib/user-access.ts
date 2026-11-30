export type ManagedProduct = "admin" | "studio";

export const ACCESS_PRODUCTS = {
  admin: {
    label: "Admin",
    description:
      "Viewer can read Admin and Portfolio content. Full access can edit content and manage access.",
    roles: [
      { value: "admin.viewer", label: "Viewer" },
      { value: "admin.full_access", label: "Full access" },
    ],
  },
  studio: {
    label: "Studio",
    description:
      "Member can use personal files, Scratchpad, Expense Tracker, games, and saved tools.",
    roles: [{ value: "studio.member", label: "Member" }],
  },
} as const;

export interface ProductAccess {
  status: string;
  active: boolean;
  roles: string[];
  revision: string | null;
}

export type UserProductAccess = Record<ManagedProduct, ProductAccess>;

export function emptyProductAccess(): ProductAccess {
  return { status: "unassigned", active: false, roles: [], revision: null };
}

/** Validate product/role pairs together so a Studio request cannot assign Admin privileges. */
export function parseProductAccessChange(
  body: unknown,
): {
  userId: string;
  product: ManagedProduct;
  role: string | null;
  revision: string | null;
} | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  if (
    typeof value.user_id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value.user_id,
    )
  )
    return null;
  if (value.product !== "admin" && value.product !== "studio") return null;
  const product = value.product;
  if (
    value.role !== null &&
    !ACCESS_PRODUCTS[product].roles.some((role) => role.value === value.role)
  )
    return null;
  if (
    value.expected_revision !== null &&
    (typeof value.expected_revision !== "string" ||
      !value.expected_revision ||
      value.expected_revision.length > 64)
  )
    return null;
  return {
    userId: value.user_id,
    product,
    role: value.role as string | null,
    revision: value.expected_revision as string | null,
  };
}
