import { redirect } from "next/navigation";
import { LegalDocumentPage } from "@/components/legal/legal-document-page";
import { buildPublicPageMetadata } from "@/lib/seo/config";
export const dynamic = "force-dynamic";
export const metadata = buildPublicPageMetadata({
  title: "Cookie Policy",
  description: "Read Jayant Goyal’s published cookie policy.",
  pathname: "/cookies",
});
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ version?: string; product?: string }>;
}) {
  const search = await searchParams;
  if (search.version || search.product) redirect("/cookies");
  return <LegalDocumentPage documentId="cookies" />;
}
