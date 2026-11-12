import { redirect } from "next/navigation";
import { authorizeAdminCapability } from "@/lib/access";
import { PolicyManager } from "./policy-manager";
export const metadata = { title: "Legal Policies" };
export default async function Page() {
  const access = await authorizeAdminCapability("admin.policies.manage");
  if (!access.authorized)
    redirect(access.status === 401 ? "/welcome" : "/unauthorized");
  return <PolicyManager />;
}
