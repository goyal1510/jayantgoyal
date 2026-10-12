import { SITE_URL } from "./config";

export function buildProductionRobotsContent(siteUrl = SITE_URL) {
  return `User-agent: *
Allow: /
Disallow: /api/
Disallow: /mfa-verify
Disallow: /reset-password
Disallow: /forgot-password

User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: Bytespider
Disallow: /

User-agent: Amazonbot
Disallow: /

Sitemap: ${siteUrl}/sitemap.xml
`;
}
