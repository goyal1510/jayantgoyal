import { permanentRedirect } from "next/navigation";

export default function LegacyBlogWorkspacePage() {
  permanentRedirect("/portfolio/blog");
}
