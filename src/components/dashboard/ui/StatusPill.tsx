import { cn } from "@/lib/utils";
import { TONE, type Tone } from "@/components/patterns";


/**
 * Status label (dot + coloured text) for table rows. Colour resolves from the
 * shared traffic-light tones — the only place hue is allowed besides the
 * F-mark (ADR 0001). For a borderless dot+label use `StatusBadge` from patterns.
 */
export function StatusPill({
  tone = "neutral",
  label,
  className,
}: {
  tone?: Tone;
  label: string;
  /** Accepted for compatibility; the dot no longer animates. */
  pulse?: boolean;
  className?: string;
}) {
  const dot = TONE[tone].dot;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[13px] font-medium capitalize",
        tone === "neutral" ? "text-foreground/80" : TONE[tone].text,
        className,
      )}
    >
      <span className="relative flex h-2 w-2">
                <span className={cn("relative inline-flex h-2 w-2 rounded-full", dot)} />
      </span>
      {label}
    </span>
  );
}

/** Mono HTTP-method chip, e.g. POST. Monochrome (method isn't a status). */
export function MethodChip({ method, className }: { method: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border border-foreground/15 px-1.5 py-0.5 text-[11px] font-mono font-medium text-foreground/80",
        className,
      )}
    >
      {method.toUpperCase()}
    </span>
  );
}
