import { Check, CircleDashed, RotateCcw } from "lucide-react";
import type { Verdict } from "@/types/api";
import { cn } from "@/lib/utils";

export const VERDICT = {
  understood: { label: "Understood", tone: "text-sage border-sage/40 bg-sage/10", Icon: Check },
  partial: { label: "Partly understood", tone: "text-amber border-amber/40 bg-amber/10", Icon: CircleDashed },
  not_yet: { label: "Not yet", tone: "text-clay border-clay/40 bg-clay/10", Icon: RotateCcw },
} as const;

/** Verdict colour is always paired with a text label, never colour alone. */
export function VerdictBadge({
  verdict,
  label,
  className,
}: {
  verdict: Verdict;
  /** Optional translated label. */
  label?: string;
  className?: string;
}) {
  const v = VERDICT[verdict];
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center gap-2 rounded-xs border px-3 text-sm font-medium whitespace-nowrap",
        v.tone,
        className
      )}
    >
      <v.Icon className="size-3.5" aria-hidden />
      {label ?? v.label}
    </span>
  );
}
