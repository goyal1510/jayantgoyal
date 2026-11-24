import { redirect } from "next/navigation";

/** Retains old expense entry bookmarks while the dashboard owns record sheets. */
export default function Page() {
  redirect("/expenses/dashboard");
}
