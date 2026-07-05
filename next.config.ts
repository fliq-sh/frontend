import type { NextConfig } from "next";

// Security headers applied to every response. These are framework-agnostic and
// carry no risk of breaking Clerk / Cloudflare / Google Fonts, so they ship
// unconditionally. A full Content-Security-Policy is deliberately NOT set here:
// it needs a report-only tuning pass against Clerk (clerk.fliq.sh), the
// Cloudflare Insights beacon, and Google Fonts before it can be enforced.
const securityHeaders = [
  // Clickjacking: the authenticated dashboard (token creation, signing-secret
  // reveal, Stripe checkout) must never be framed by another origin.
  { key: "X-Frame-Options", value: "DENY" },
  // Belt-and-braces for X-Frame-Options on CSP-aware browsers.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Stop MIME sniffing turning a non-script response into executable script.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Don't leak full dashboard URLs (which can carry ids) to third parties.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Force HTTPS for two years, including subdomains. The site is HTTPS-only.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Proxy /api/* → Go backend.
  // This avoids CORS in local dev: browser calls /api/... (same origin),
  // Next.js forwards server-side to BACKEND_URL.
  // In production, set NEXT_PUBLIC_API_URL to the real backend URL instead
  // (e.g. https://api.fliq.sh) and the proxy is bypassed entirely.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.BACKEND_URL ?? "http://localhost:8080"}/:path*`,
      },
    ];
  },
};

export default nextConfig;
