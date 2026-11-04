import { resolveAuthApplicationOrigin } from "@jayantgoyal/web-auth/entry";
import type { NextConfig } from "next";

const localCookieDomain = process.env.NEXT_PUBLIC_AUTH_COOKIE_DOMAIN?.trim()
  .toLowerCase()
  .replace(/^\.+/, "");
const allowedDevOrigins = localCookieDomain?.endsWith(".localhost")
  ? [`auth.${localCookieDomain}`]
  : [];

const securityHeaders = [
  { key: "Cache-Control", value: "private, no-store, max-age=0" },
  { key: "Pragma", value: "no-cache" },
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "img-src 'self' data: blob: https://avatars.githubusercontent.com https://*.githubusercontent.com https://*.googleusercontent.com https://*.supabase.co",
      `connect-src 'self' https://*.supabase.co wss://*.supabase.co ${resolveAuthApplicationOrigin()}`,
      "frame-src 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
];

const publicPreviewHeaders = [{ key: "X-Robots-Tag", value: "index, follow" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins,
  transpilePackages: [
    "@jayantgoyal/web-auth",
    "@jayantgoyal/web-brand",
    "@jayantgoyal/web-urls",
    "@jayantgoyal/web-ui",
  ],
  typescript: { ignoreBuildErrors: true },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      { source: "/", headers: publicPreviewHeaders },
      { source: "/welcome", headers: publicPreviewHeaders },
    ];
  },
};

export default nextConfig;
