import "server-only";
import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { listMyCapabilities } from "@jayantgoyal/web-auth/authorization";
import { ADMIN_CAPABILITIES, authorizeAdminCapability } from "./access";
import { readBlogPost } from "./content-data";
import { castPortfolioRecord } from "./portfolio-admin-data";
import type { BlogPost } from "./types";

/** Request-local permissions shape the UI; every mutation still reauthorizes in its API. */
export const readBlogAccess = cache(async () => {
  const auth = await authorizeAdminCapability(ADMIN_CAPABILITIES.portfolioRead);
  if (!auth.authorized)
    redirect(auth.status === 401 ? "/welcome" : "/unauthorized");
  const result = await listMyCapabilities(auth.supabase);
  if (result.error)
    throw new Error("Unable to verify blog permissions. Please try again.");
  const capabilities = new Set(result.capabilities);
  return {
    client: auth.supabase,
    permissions: {
      canCreate: capabilities.has(ADMIN_CAPABILITIES.portfolioCreate),
      canUpdate: capabilities.has(ADMIN_CAPABILITIES.portfolioUpdate),
      canDelete: capabilities.has(ADMIN_CAPABILITIES.portfolioDelete),
    },
  };
});

/** Reads exactly one authorized article without interpreting database failures as missing posts. */
export async function loadBlogPost(id: string) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  )
    notFound();
  const access = await readBlogAccess();
  const post = await readBlogPost(access.client, id);
  if (!post) notFound();
  return {
    post: castPortfolioRecord<BlogPost>(post),
    permissions: access.permissions,
  };
}
