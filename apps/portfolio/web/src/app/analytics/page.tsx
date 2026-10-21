import type { Metadata } from "next";
import Link from "next/link";

import { EditorialSubpageHeader } from "@/components/editorial/subpage-header";
import { getCloudflareWebVitals } from "@/lib/analytics/cloudflare-rum-server";
import { getCloudflareTraffic } from "@/lib/analytics/cloudflare-server";
import { parseTrafficRange } from "@/lib/analytics/cloudflare-traffic";
import { getPortfolioShellData } from "@/lib/portfolio/editorial-server";
import { buildPublicPageMetadata } from "@/lib/seo/config";

import styles from "./analytics.module.css";
import { ExperiencePanel } from "./experience-panel";
import { GeographyPanel } from "./geography-panel";
import { TrafficDashboard } from "./traffic-dashboard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { sectionContent } = await getPortfolioShellData();
  const content = sectionContent.analytics;

  return buildPublicPageMetadata({
    title: content.accent || "Live Site Analytics",
    description: content.supportingText || content.description,
    pathname: "/analytics",
  });
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[] }>;
}) {
  const { range: requestedRange } = await searchParams;
  const range = parseTrafficRange(requestedRange);
  const [shell, traffic, webVitals] = await Promise.all([
    getPortfolioShellData(),
    getCloudflareTraffic(range),
    getCloudflareWebVitals(range),
  ]);
  const analytics = shell.sectionContent.analytics;

  return (
    <main className={`editorial-page ${styles.page}`}>
      <EditorialSubpageHeader
        brandLabel={shell.profile.name}
        navigation={shell.navigation}
        contact={shell.sectionContent.contact}
      />
      <div id="page-content" tabIndex={-1} />

      <section className={`shell ${styles.hero}`}>
        <div>
          <span className={styles.eyebrow}>
            {analytics.eyebrow || "Live site analytics"}
          </span>
          <h1 id="traffic-heading">{analytics.accent || analytics.headline}</h1>
        </div>
        <div className={styles.heroNote}>
          <span className={styles.liveIndicator}>
            {traffic.ok
              ? "Cloudflare / latest snapshot"
              : "Cloudflare / unavailable"}
          </span>
          <p>{analytics.supportingText || analytics.description}</p>
        </div>
      </section>

      {traffic.ok ? (
        <>
          {traffic.snapshot.points.length === 0 ? (
            <p className="shell" role="status">
              Cloudflare recorded no edge traffic for this period.
            </p>
          ) : null}
          <TrafficDashboard snapshot={traffic.snapshot} />
          <GeographyPanel
            countries={traffic.snapshot.countries}
            range={traffic.snapshot.range}
            totalRequests={traffic.snapshot.totals.requests}
            webVitals={webVitals.ok ? webVitals.snapshot.countries : []}
          />
          <ExperiencePanel result={webVitals} />
        </>
      ) : (
        <section className={`shell ${styles.unavailable}`}>
          <span>Analytics temporarily unavailable</span>
          <h2>The live edge feed could not be loaded.</h2>
          <p>
            Traffic data could not be refreshed. You can retry or return to the
            work.
          </p>
          <p>
            <a className="text-link" href={`/analytics?range=${range}`}>
              Retry analytics
            </a>
            {" · "}
            <Link className="text-link" href="/work">
              View work
            </Link>
          </p>
        </section>
      )}
    </main>
  );
}
