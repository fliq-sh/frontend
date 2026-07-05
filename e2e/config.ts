// Shared config for the Playwright E2E suite. See e2e/README.md.

// The HS256 secret used to mint local dev tokens. It MUST match the `JWT_SECRET`
// of the `server` service in docker-compose.e2e.yml — the local core-api runs in
// its HS256 auth-fallback mode (no CLERK_JWKS_URL) and validates tokens with it.
export const E2E_JWT_SECRET =
  process.env.E2E_JWT_SECRET ?? "fliq-e2e-hs256-local-secret-0123456789abcdef";

// Port the Playwright-managed `next dev` server listens on (kept off :3000 so it
// never collides with an ordinary local dev server).
export const WEB_PORT = 3100;
export const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${WEB_PORT}`;

// The core-api HTTP server, published to the host by docker-compose.e2e.yml.
// Tests seed/inspect data by calling it directly with a minted bearer token; the
// browser reaches it only through the Next.js `/api/*` rewrite (BACKEND_URL).
export const API_URL = process.env.E2E_API_URL ?? "http://localhost:8080";

// A public endpoint the scheduler is allowed to execute against (core-api's
// safedialer blocks all private IPs, so an in-compose sink is unreachable). Used
// by the "job runs" / billing-charge tests. Override if example.com is ever
// unreachable from the runner.
export const EXEC_TARGET_URL = process.env.E2E_EXEC_TARGET_URL ?? "https://example.com/";
