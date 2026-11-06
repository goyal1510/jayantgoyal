import { redirect } from "next/navigation";
import { applicationUrl } from "@jayantgoyal/web-urls";
/** Keep the old URL pointing to the current canonical policy. */
export default function Page() {
  redirect(
    applicationUrl(
      "portfolio",
      "/terms",
      process.env.NEXT_PUBLIC_PORTFOLIO_URL,
    ),
  );
}
