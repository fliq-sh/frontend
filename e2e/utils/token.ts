import { createHmac } from "node:crypto";
import { E2E_JWT_SECRET } from "../config";

function b64url(input: string): string {
  return Buffer.from(input).toString("base64url");
}

/**
 * Mint an HS256 JWT that the local core-api accepts as user `sub`. This is the
 * backend's local-dev auth fallback (see core-api internal/http/middleware/auth.go
 * — HS256 is used whenever CLERK_JWKS_URL is empty) and mirrors what
 * core-api/scripts/gentoken.go produces. On first use the `sub` is auto-provisioned
 * by the API with a fresh credit balance, so every distinct `sub` is an isolated user.
 *
 * Pass a negative `expiresInSec` to mint an already-expired token (the API returns 401).
 */
export function mintToken(sub: string, expiresInSec = 3600, secret = E2E_JWT_SECRET): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(JSON.stringify({ sub, iat: now, exp: now + expiresInSec }));
  const signingInput = `${header}.${payload}`;
  const signature = createHmac("sha256", secret).update(signingInput).digest("base64url");
  return `${signingInput}.${signature}`;
}
