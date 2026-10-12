import { buildProductionRobotsContent } from "@/lib/seo/robots";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { isProductionStudioHost } from "@/lib/seo/config";


export async function GET() {
  if (!isProductionStudioHost((await headers()).get("host"))) {
    return new NextResponse("User-agent: *\nDisallow: /\n", {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new NextResponse(buildProductionRobotsContent(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
