// Traffic-light semantics — the ONE place colour is allowed on the frontend
// besides the iridescent F-mark (see docs/adr/0001). Every status pill, dot,
// and stat tile resolves its colour here, so "green = good, amber = retrying,
// red = failed" stays consistent across marketing and dashboard.
//
// Class strings are written out in full (not interpolated) so Tailwind's
// compiler can see them. The colours are CSS variables (globals.css) so the dark
// marketing pages and the light dashboard each get readable values.

export type Tone = "success" | "warning" | "danger" | "neutral";

export interface ToneTokens {
  /** Foreground text for the label. */
  text: string;
  /** Solid dot / fill. */
  dot: string;
  /** Icon colour. */
  icon: string;
}

export const TONE: Record<Tone, ToneTokens> = {
  success: { text: "text-[var(--tone-ok-text)]",   dot: "bg-[var(--tone-ok-dot)]",   icon: "text-[var(--tone-ok-dot)]"   },
  warning: { text: "text-[var(--tone-warn-text)]", dot: "bg-[var(--tone-warn-dot)]", icon: "text-[var(--tone-warn-dot)]" },
  danger:  { text: "text-[var(--tone-err-text)]",  dot: "bg-[var(--tone-err-dot)]",  icon: "text-[var(--tone-err-dot)]"  },
  neutral: { text: "text-foreground/60",  dot: "bg-foreground/40",  icon: "text-foreground/60"  },
};

/** Map a Fliq job/execution status string onto a traffic-light tone. */
export function jobStatusTone(status: string): Tone {
  switch (status) {
    case "success":
    case "succeeded":
    case "completed":
      return "success";
    case "pending":
    case "scheduled":
    case "retrying":
    case "degraded":
      return "warning";
    case "failed":
    case "error":
    case "cancelled":
    case "canceled":
      return "danger";
    // running / active / unknown are in-flight or neutral states.
    default:
      return "neutral";
  }
}
