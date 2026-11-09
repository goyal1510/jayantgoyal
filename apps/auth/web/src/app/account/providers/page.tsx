import { redirect } from "next/navigation";

export default function LegacyAccountPage() {
  redirect("/account/security?section=providers");
}
