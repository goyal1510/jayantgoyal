import { ConsentedAnalytics } from "@jayantgoyal/web-ui/consented-analytics";
import { PrivacyControls } from "@jayantgoyal/web-ui/privacy-controls";
import { Toaster } from "@jayantgoyal/web-ui/sonner";
import "./globals.css";

import type { Metadata } from "next";
import { Suspense } from "react";
import { DM_Sans, Instrument_Serif, Jost } from "next/font/google";
import Script from "next/script";
import { APP_BRANDS } from "@jayantgoyal/web-brand";
import { buildAppRootMetadata } from "@jayantgoyal/web-seo";

import { PageScrollProgress } from "@/components/editorial/page-scroll-progress";
import { PortfolioAnalytics } from "@/components/editorial/portfolio-analytics";
import { PortfolioFooter } from "@/components/editorial/portfolio-footer";
import { PortfolioWebMcp } from "@/components/editorial/portfolio-webmcp";
import { ScrollToTop } from "@/components/editorial/scroll-to-top";
import { AGENT_DISCOVERY_PATHS } from "@/lib/agent-discovery";
import { PERSON_NAME, SITE_URL } from "@/lib/seo/config";

const sans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-serif",
});

const wordmark = Jost({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-wordmark",
});

const colorThemeScript = `(() => { try { const saved = localStorage.getItem("portfolio-color-theme"); const dark = saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); document.documentElement.classList.toggle("dark", dark); document.documentElement.style.colorScheme = dark ? "dark" : "light"; } catch {} })();`;

export function generateMetadata(): Metadata {
  const shouldIndex = process.env.VERCEL_ENV === "production";

  return buildAppRootMetadata({
    appId: "portfolio",
    siteUrl: SITE_URL,
    canonicalUrl: SITE_URL,
    title: APP_BRANDS.portfolio.defaultTitle,
    description: APP_BRANDS.portfolio.description,
    type: "profile",
    keywords: [
      PERSON_NAME,
      "full-stack developer",
      "portfolio",
      "Next.js",
      "React",
      "TypeScript",
      "Supabase",
    ],
    robots: {
      index: shouldIndex,
      follow: shouldIndex,
    },
  });
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link
          rel="api-catalog"
          href={AGENT_DISCOVERY_PATHS.apiCatalog}
          type="application/linkset+json"
        />
        <link
          rel="describedby"
          href={AGENT_DISCOVERY_PATHS.aiCatalog}
          type="application/json"
        />
        <Script id="portfolio-color-theme" strategy="beforeInteractive">
          {colorThemeScript}
        </Script>
      </head>
      <body
        className={`portfolio-site ${sans.variable} ${serif.variable} ${wordmark.variable}`}
      >
        <Toaster
          toastOptions={{
            style: {
              background: "var(--paper-bright)",
              color: "var(--ink)",
              borderColor: "var(--line)",
            },
          }}
        />
        <a className="portfolio-skip-link" href="#page-content">
          Skip to content
        </a>
        <PrivacyControls portfolioOrigin={SITE_URL} />
        <ConsentedAnalytics measurementId="G-YVBSLSQXFJ" />
        <PortfolioAnalytics />
        <PortfolioWebMcp />
        <PageScrollProgress />
        <ScrollToTop />
        <div className="portfolio-site__content">{children}</div>
        <Suspense fallback={null}>
          <PortfolioFooter />
        </Suspense>
      </body>
    </html>
  );
}
