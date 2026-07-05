import type { APIRequestContext } from "@playwright/test";

/**
 * Thin client over the core-api REST endpoints, bound to a single user's bearer
 * token. Tests use it to seed preconditions and check backend state directly —
 * fast and deterministic — rather than driving every setup step through the UI.
 * The paths mirror the frontend's own `src/lib/api.ts` (root paths, no /v1).
 */
export class BackendApi {
  constructor(private readonly request: APIRequestContext) {}

  private async ok(res: import("@playwright/test").APIResponse, what: string) {
    if (!res.ok()) throw new Error(`${what} → ${res.status()}: ${await res.text()}`);
    return res;
  }

  async createJob(input: {
    url: string;
    method?: string;
    scheduled_at?: string;
    max_retries?: number;
    timeout_seconds?: number;
  }): Promise<{ id: string }> {
    const body = {
      method: "GET",
      scheduled_at: new Date().toISOString(),
      max_retries: 1,
      timeout_seconds: 30,
      ...input,
    };
    const res = await this.ok(await this.request.post("/jobs", { data: body }), "createJob");
    return res.json();
  }

  /**
   * Seed `n` jobs, each with a distinct URL so pagination pages can be de-duped
   * (the keyset-pagination regression check). Defaults to a far-future
   * `scheduled_at` so the scheduler leaves them `pending` (stable list).
   */
  async seedJobs(n: number, opts: { tag?: string; scheduledAt?: string } = {}): Promise<string[]> {
    const tag = opts.tag ?? "job";
    const scheduled_at = opts.scheduledAt ?? new Date(Date.now() + 3_600_000).toISOString();
    const urls: string[] = [];
    for (let i = 0; i < n; i++) {
      const url = `https://example.com/e2e/${tag}/${String(i).padStart(4, "0")}`;
      await this.createJob({ url, method: "GET", scheduled_at });
      urls.push(url);
    }
    return urls;
  }

  async getBalance(): Promise<{ balance: number; plan: string; daily_limit: number }> {
    const res = await this.ok(await this.request.get("/billing/balance"), "getBalance");
    return res.json();
  }
}
