"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Webhook, ShieldCheck, KeyRound } from "lucide-react";
import { useApi, createWebhookDeliveriesApi, WebhookDelivery } from "@/lib/api";
import { useCursorList } from "@/hooks/use-cursor-list";
import { usePoll } from "@/hooks/use-poll";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { type Tone } from "@/components/patterns";
import {
  PageHeader,
  SectionCard,
  StatusPill,
  SearchInput,
  Pagination,
  RefreshControls,
  RelativeTime,
  Empty,
} from "./ui";

// Delivery status → traffic-light tone. delivered = done, failed = gave up,
// pending/delivering are still in flight (a retry may yet succeed).
function deliveryTone(status: string): Tone {
  switch (status) {
    case "delivered":
      return "success";
    case "failed":
      return "danger";
    case "pending":
      return "warning";
    default:
      return "neutral"; // delivering
  }
}

function StatusCode({ code }: { code?: number | null }) {
  if (code == null) return <span className="text-foreground/40">—</span>;
  const tone = code >= 200 && code < 300 ? "text-green-300" : "text-red-300";
  return <span className={`tabular-nums ${tone}`}>{code}</span>;
}

export default function WebhookDeliveriesTable() {
  const { apiFetch } = useApi();
  const [search, setSearch] = useState("");
  const [auto, setAuto] = useState(true);

  const fetcher = useCallback(
    async (cursor: string | undefined) => {
      const res = await createWebhookDeliveriesApi(apiFetch).list({ limit: 25, cursor });
      return { items: res.deliveries ?? [], nextCursor: res.next_cursor };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const list = useCursorList<WebhookDelivery>(fetcher, []);
  usePoll(list.reload, 10_000, auto);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list.items;
    return list.items.filter(
      (d) =>
        d.url.toLowerCase().includes(q) ||
        d.event.toLowerCase().includes(q) ||
        (d.job_id ?? "").toLowerCase().includes(q),
    );
  }, [list.items, search]);

  const isEmpty = !list.loading && list.items.length === 0 && !list.hasPrev;

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <PageHeader
        title="Webhooks"
        description="Every webhook Fliq POSTs when a job finishes — delivered at least once, retried with backoff, and logged here."
        actions={
          <RefreshControls onRefresh={list.reload} loading={list.loading} auto={auto} onToggleAuto={setAuto} />
        }
      />

      {/* How it works — points at where the signing secret lives. */}
      <SectionCard>
        <div className="flex flex-col gap-3 text-sm text-foreground/70">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-foreground/50" />
            <p>
              Set a job&apos;s <span className="font-mono text-foreground/85">webhook_url</span> and Fliq POSTs a signed
              JSON body on <span className="text-foreground/85">completion</span> or{" "}
              <span className="text-foreground/85">permanent failure</span>. Non-2xx or unreachable endpoints are retried
              with exponential backoff until they succeed or the attempt budget runs out.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-foreground/50" />
            <p>
              Verify each delivery with the{" "}
              <span className="font-mono text-foreground/85">X-Fliq-Signature</span> header and your{" "}
              <Link href="/app/settings" className="text-foreground/85 underline-offset-2 hover:underline">
                webhook signing secret
              </Link>
              .
            </p>
          </div>
        </div>
      </SectionCard>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-foreground/58">
          {list.loading ? "Loading…" : `${filtered.length} deliver${filtered.length === 1 ? "y" : "ies"} on this page`}
          {search && " (filtered)"}
        </p>
        <SearchInput value={search} onChange={setSearch} placeholder="Filter by URL, event or job ID…" className="sm:w-72" />
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-foreground/10 md:block">
        <Table>
          <TableHeader>
            <TableRow className="border-foreground/10 hover:bg-transparent">
              <TableHead className="text-foreground/60">Status</TableHead>
              <TableHead className="text-foreground/60">Event</TableHead>
              <TableHead className="text-foreground/60">Endpoint</TableHead>
              <TableHead className="text-foreground/60">Code</TableHead>
              <TableHead className="text-foreground/60">Attempts</TableHead>
              <TableHead className="text-foreground/60">Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i} className="border-foreground/10">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow className="border-foreground/10 hover:bg-transparent">
                <TableCell colSpan={6} className="p-0">
                  <Empty
                    icon={Webhook}
                    title={isEmpty ? "No webhook deliveries yet" : "No deliveries match"}
                    description={
                      isEmpty
                        ? "Schedule a job with a webhook_url and its delivery will show up here."
                        : "Try a different search term."
                    }
                  />
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((d) => (
                <TableRow key={d.id} className="border-foreground/10 hover:bg-foreground/[0.03]">
                  <TableCell>
                    <StatusPill
                      tone={deliveryTone(d.status)}
                      label={d.status}
                      pulse={d.status === "delivering"}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-foreground/80">{d.event}</TableCell>
                  <TableCell className="max-w-[260px]">
                    <span className="block truncate text-sm text-foreground/85" title={d.url}>{d.url}</span>
                    {d.status === "failed" && d.last_error && (
                      <span className="mt-0.5 block truncate text-[11px] text-red-300/80" title={d.last_error}>
                        {d.last_error}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm"><StatusCode code={d.status_code} /></TableCell>
                  <TableCell className="text-sm tabular-nums text-foreground/70">
                    {d.attempts}/{d.max_attempts}
                  </TableCell>
                  <TableCell className="text-sm text-foreground/70">
                    <RelativeTime date={d.created_at} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="flex flex-col gap-2 md:hidden">
        {list.loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
        ) : filtered.length === 0 ? (
          <SectionCard noPadding>
            <Empty
              icon={Webhook}
              title={isEmpty ? "No webhook deliveries yet" : "No deliveries match"}
              description={isEmpty ? "Schedule a job with a webhook_url to see deliveries here." : "Try a different search term."}
            />
          </SectionCard>
        ) : (
          filtered.map((d) => (
            <div key={d.id} className="rounded-xl border border-foreground/10 bg-foreground/[0.02] p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <StatusPill tone={deliveryTone(d.status)} label={d.status} pulse={d.status === "delivering"} />
                <span className="text-[11px] text-foreground/58">
                  <RelativeTime date={d.created_at} />
                </span>
              </div>
              <p className="truncate font-mono text-xs text-foreground/80" title={d.url}>{d.url}</p>
              <p className="mt-1 text-[11px] text-foreground/58">
                {d.event} · {d.attempts}/{d.max_attempts} attempts · <StatusCode code={d.status_code} />
              </p>
              {d.status === "failed" && d.last_error && (
                <p className="mt-1 truncate text-[11px] text-red-300/80" title={d.last_error}>{d.last_error}</p>
              )}
            </div>
          ))
        )}
      </div>

      <Pagination
        onPrev={list.goPrev}
        onNext={list.goNext}
        hasPrev={list.hasPrev}
        hasNext={list.hasNext}
        disabled={list.loading}
        page={list.page}
      />
    </div>
  );
}
