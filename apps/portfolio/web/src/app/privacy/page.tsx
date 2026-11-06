import { redirect } from "next/navigation";
import { LegalDocumentPage } from "@/components/legal/legal-document-page";
import { buildPublicPageMetadata } from "@/lib/seo/config";
export const dynamic = "force-dynamic";
export const metadata = buildPublicPageMetadata({
  title: "Privacy Policy",
  description: "Read Jayant Goyal’s published privacy policy.",
  pathname: "/privacy",
});
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ version?: string; product?: string }>;
}) {
  const search = await searchParams;
  if (search.version || search.product) redirect("/privacy");
  return <LegalDocumentPage documentId="privacy" />;
}
