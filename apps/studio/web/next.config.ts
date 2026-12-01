import { resolveAuthApplicationOrigin } from "@jayantgoyal/web-auth/entry";
import type { NextConfig } from "next";
import { applicationOrigin } from "@jayantgoyal/web-urls";

const localCookieDomain = process.env.NEXT_PUBLIC_AUTH_COOKIE_DOMAIN?.trim()
  .toLowerCase()
  .replace(/^\.+/, "");
const allowedDevOrigins = localCookieDomain?.endsWith(".localhost")
  ? [`studio.${localCookieDomain}`]
  : [];

const PORTFOLIO_URL = applicationOrigin(
  "portfolio",
  process.env.NEXT_PUBLIC_PORTFOLIO_URL,
);

const portfolioSectionRedirects = [
  ["/home", "/"],
  ["/about", "/about"],
  ["/skills", "/engineering"],
  ["/experience", "/about#experience"],
  ["/projects", "/work"],
  ["/work", "/work"],
  ["/writing", "/blog"],
  ["/activity", "/#activity"],
  ["/certificates", "/about#experience"],
  ["/contact", "/contact"],
] as const;

const noindexHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins,
  transpilePackages: [
    "@jayantgoyal/web-urls",
    "@jayantgoyal/web-seo",
    "@jayantgoyal/web-ui",
  ],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
    ],
  },
  async redirects() {
    return [
      ...portfolioSectionRedirects.map(([source, destination]) => ({
        source,
        destination: `${PORTFOLIO_URL}${destination}`,
        permanent: true,
      })),
      {
        source: "/writing/:path*",
        destination: `${PORTFOLIO_URL}/blog/:path*`,
        permanent: true,
      },
      {
        source: "/blogs",
        destination: `${PORTFOLIO_URL}/blog`,
        permanent: true,
      },
      {
        source: "/blog/:path*",
        destination: `${PORTFOLIO_URL}/blog/:path*`,
        permanent: true,
      },
      {
        source: "/resume",
        destination: `${PORTFOLIO_URL}/resume`,
        permanent: true,
      },
      {
        source: "/api/contact",
        destination: `${PORTFOLIO_URL}/api/contact`,
        permanent: false,
      },
      {
        source: "/api/resume",
        destination: `${PORTFOLIO_URL}/api/resume`,
        permanent: false,
      },
      {
        source: "/tools/workspace/:path*",
        destination: "/tools",
        permanent: true,
      },
      {
        source: "/messenger/:path*",
        destination: "/scratchpad/:path*",
        permanent: true,
      },
      {source:"/calculator/:path*",destination:"/expenses",permanent:true},
      {source:"/products/currency-calculator",destination:"/products/expense-tracker",permanent:true},
      ...[
        "/weather/:path*",
        "/github-stats/:path*",
        "/custom-calculator/:path*",
        "/activity-tracker/:path*",
        "/products/weather",
        "/products/github-stats",
        "/products/custom-calculator",
        "/products/activity-tracker",
      ].map((source) => ({
        source,
        destination: "/products",
        permanent: true,
      })),
    ];
  },
  async headers() {
    return [
      {
        source: "/expenses/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/files/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/games/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/scratchpad/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/spreadsheet/:path*",
        headers: noindexHeaders,
      },
      {
        source: "/welcome",
        headers: noindexHeaders,
      },
      {
        source: "/forgot-password",
        headers: noindexHeaders,
      },
      {
        source: "/reset-password",
        headers: noindexHeaders,
      },
      {
        source: "/mfa-verify",
        headers: noindexHeaders,
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob: https://avatars.githubusercontent.com https://*.githubusercontent.com https://*.googleusercontent.com https://*.supabase.co https://api.qrserver.com",
              `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://www.google-analytics.com https://api.resend.com ${resolveAuthApplicationOrigin()}`,
              "frame-src blob:",
              "media-src 'self' blob: https://*.supabase.co",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
          {
            key: "Link",
            value:
              '</.well-known/api-catalog>; rel="api-catalog", </llms.txt>; rel="ai-content"',
          },
        ],
      },
      // Cache static assets aggressively
      {
        source: "/assets/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
