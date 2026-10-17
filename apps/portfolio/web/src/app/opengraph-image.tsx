import { ImageResponse } from "next/og";
import { PERSON_BRAND } from "@jayantgoyal/web-brand";

import { getPortfolioShellData } from "@/lib/portfolio/editorial-server";

export const alt = `${PERSON_BRAND.name} | Software Engineer`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 60;

/** Keep social identity and availability aligned with the live portfolio copy. */
export default async function PortfolioSocialImage() {
  const { profile } = await getPortfolioShellData();
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          background: "#f3f0e7",
          color: "#171716",
          padding: "64px",
        }}
      >
        <div style={{ display: "flex", fontSize: 32 }}>{profile.name}</div>
        <div style={{ display: "flex", fontSize: 98, letterSpacing: "-5px" }}>
          {profile.role}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 30,
            borderTop: "2px solid #d2cec2",
            paddingTop: 28,
            justifyContent: "space-between",
          }}
        >
          <span>{new URL(PERSON_BRAND.canonicalUrl).hostname}</span>
          <span>{profile.availability}</span>
        </div>
      </div>
    ),
    size,
  );
}
