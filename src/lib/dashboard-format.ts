import { format, parseISO } from "date-fns";

export interface DayBucket {
  date: string; // UTC day, "YYYY-MM-DD"
  job_executions: number;
  buffer_executions: number;
}

// /stats/usage only returns days that had executions, and its window
// (now − N days) touches N + 1 UTC dates. Returns one bucket per date,
// oldest → newest, ending today (UTC).
export function fillDays<T extends DayBucket>(sparse: T[], days: number, now = new Date()): DayBucket[] {
  const byDate = new Map<string, DayBucket>(sparse.map((b) => [b.date, b]));
  const out: DayBucket[] = [];
  for (let i = days; i >= 0; i--) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i))
      .toISOString()
      .slice(0, 10);
    out.push(byDate.get(date) ?? { date, job_executions: 0, buffer_executions: 0 });
  }
  return out;
}

// A bucket date is a calendar day, not an instant: never shift it by timezone.
export function dayLabel(date: string): string {
  return format(parseISO(date), "MMM d");
}

// The jobs list endpoint omits attempt counts; show a dash rather than "NaN".
export function formatAttempts(job: { attempts?: number; max_retries?: number }): string {
  if (typeof job.attempts !== "number" || typeof job.max_retries !== "number") return "—";
  return `${job.attempts}/${job.max_retries + 1}`;
}
