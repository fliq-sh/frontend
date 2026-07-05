# Dashboard E2E (Playwright)

End-to-end tests that drive the `/app` dashboard in a real browser against a
**locally-composed full stack** (Postgres + core-api `server` + `scheduler`).
They cover the flows that had zero automated coverage: auth gating, creating and
running a job, creating a buffer and enqueuing an item, jobs list filters +
keyset pagination, and the billing/credits page.

## Run it

```bash
# 1. Start the backend (Postgres + migrate + core-api server & scheduler).
#    Builds the API images from ../core-api by default (a sibling checkout).
npm run e2e:up

# 2. Run the suite. Playwright starts `next dev` (NEXT_PUBLIC_E2E=1) itself.
npm run test:e2e

# 3. Tear the stack down.
npm run e2e:down
```

`npm run test:e2e:ui` opens the Playwright UI. Point at a different backend build
with `CORE_API_CONTEXT=/path/to/core-api npm run e2e:up`.

Requirements: Docker + Docker Compose, Node 22, and the Chromium browser
(`npx playwright install chromium`).

## How auth works without Clerk

The dashboard authenticates with Clerk in production. To run hermetically the
frontend has a **test-only shim, gated entirely behind `NEXT_PUBLIC_E2E=1`** (set
only by the Playwright `webServer`, never in any real deploy):

- `src/proxy.ts` — in E2E mode the middleware gates `/app` on an `e2e_token`
  cookie instead of a Clerk session (Clerk is not even constructed).
- `src/lib/api.ts` — in E2E mode `useApi()` sends that cookie's value as the
  bearer token instead of a Clerk JWT.

The token is a plain **HS256 JWT** the tests mint (`e2e/utils/token.ts`), signed
with the same secret as the composed `server` — core-api's local-dev auth
fallback (it uses HS256 whenever `CLERK_JWKS_URL` is unset). Each test uses a
**fresh random `sub`**, which the API auto-provisions on first call as an isolated
user with 100,000 free credits, so tests never interfere.

## Layout

| File | Purpose |
|---|---|
| `playwright.config.ts` | Config + the `next dev` web server (E2E env) |
| `../docker-compose.e2e.yml` | Postgres + core-api server/scheduler |
| `e2e/config.ts` | Shared secret / URLs |
| `e2e/fixtures.ts` | Per-test user, token, backend client, cookie injection |
| `e2e/utils/token.ts` | HS256 token minter (mirrors core-api `scripts/gentoken.go`) |
| `e2e/utils/api.ts` | Thin core-api client for seeding/inspecting data |
| `e2e/*.spec.ts` | The specs |

## Notes & known gaps

- **Execution needs a public target.** core-api's executor blocks private IPs
  (`internal/safedialer`, no bypass), so jobs whose state must transition use a
  public 200 endpoint — `https://example.com/`, overridable with
  `E2E_EXEC_TARGET_URL`. Both this box and GitHub runners can reach it.
- **Keyset no-drop is `test.fixme`.** `jobs.spec.ts` has a skipped test asserting
  pagination never drops a row. It's blocked on a **live core-api bug** — the
  keyset cursor drops one boundary row per page. The fix is on core-api branch
  `fix/keyset-pagination-off-by-one` (PR #63), **not yet merged to main**.
  Remove the `.fixme` once #63 lands. The `pagination advances…` test still runs
  and guards the wiring + the no-duplicate invariant.
- **No low-balance UI to test yet.** The low-balance banner lives in an open
  frontend PR (#26); once merged, add a spec that mints a near-empty balance and
  asserts the banner.
