import { test } from "node:test";
import assert from "node:assert/strict";
import { dayLabel, fillDays, formatAttempts } from "./dashboard-format.ts";

const bucket = (date, job_executions, buffer_executions = 0) => ({ date, job_executions, buffer_executions });
const NOW = new Date("2026-12-15T09:30:00Z");

test("fillDays pads a sparse series to one bucket per UTC day, ending today", () => {
  const out = fillDays([bucket("2026-12-15", 10)], 14, NOW);
  assert.equal(out.length, 15);
  assert.equal(out[0].date, "2026-12-01");
  assert.equal(out.at(-1).date, "2026-12-15");
  assert.equal(out.at(-1).job_executions, 10);
  assert.ok(out.slice(0, -1).every((b) => b.job_executions === 0 && b.buffer_executions === 0));
});

test("fillDays keeps today at zero when the last active day was earlier", () => {
  const out = fillDays([bucket("2026-12-10", 4, 2), bucket("2026-12-12", 7)], 14, NOW);
  const today = out.at(-1);
  assert.equal(today.date, "2026-12-15");
  assert.equal(today.job_executions + today.buffer_executions, 0);
  assert.equal(out.find((b) => b.date === "2026-12-10").buffer_executions, 2);
});

test("fillDays keeps the oldest partial day of the window", () => {
  const out = fillDays([bucket("2026-12-01", 3)], 14, NOW);
  assert.equal(out.reduce((n, b) => n + b.job_executions, 0), 3);
});

test("fillDays crosses month and year boundaries in UTC", () => {
  const out = fillDays([], 3, new Date("2027-01-01T23:59:59Z"));
  assert.deepEqual(out.map((b) => b.date), ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"]);
});

test("dayLabel shows the bucket's calendar day in any timezone", () => {
  assert.equal(dayLabel("2026-12-15"), "Dec 15");
  assert.equal(dayLabel("2027-01-01"), "Jan 1");
});

test("formatAttempts shows a dash when the list API omits attempt counts", () => {
  assert.equal(formatAttempts({}), "—");
  assert.equal(formatAttempts({ attempts: 2 }), "—");
  assert.equal(formatAttempts({ max_retries: 3 }), "—");
});

test("formatAttempts shows attempts out of total tries", () => {
  assert.equal(formatAttempts({ attempts: 1, max_retries: 3 }), "1/4");
  assert.equal(formatAttempts({ attempts: 0, max_retries: 0 }), "0/1");
});
