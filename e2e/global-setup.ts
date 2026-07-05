import { API_URL } from "./config";

// Gate the whole suite on the composed core-api being reachable. `docker compose
// up` returns before the server has finished binding, so poll /health briefly and
// fail with an actionable message if the stack was never started.
export default async function globalSetup() {
  const deadline = Date.now() + 60_000;
  let lastErr: unknown = "timed out";
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${API_URL}/health`);
      if (res.ok) return;
      lastErr = `HTTP ${res.status}`;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(
    `core-api not reachable at ${API_URL}/health — start the stack first (\`npm run e2e:up\`). Last error: ${lastErr}`,
  );
}
