import { redirect } from "next/navigation";
import { authorizeAdminCapability } from "@/lib/access";
import { AccessManager } from "./access-manager";
export const metadata = { title: "Access Control" };
export default async function Page() {
  const access = await authorizeAdminCapability("admin.access.read");
  if (!access.authorized)
    redirect(access.status === 401 ? "/welcome" : "/unauthorized");
  const manage = await authorizeAdminCapability("admin.access.manage");
  return (
    <AccessManager
      canManage={manage.authorized}
      currentUserId={access.user.id}
    />
  );
}
