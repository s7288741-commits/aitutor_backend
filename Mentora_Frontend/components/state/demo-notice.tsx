import { IS_MOCK } from "@/services/api";
import { cn } from "@/lib/utils";

const COPY = {
  ai: "Demo mode: the backend is not connected yet, so hints and explanation feedback are simulated.",
  data: "Demo mode: the backend is not connected yet. Figures come from this browser’s local demo sessions.",
  sample: "Synthetic sample class for preview only. These are not real students.",
};

/** Visible on every breakpoint whenever the app is not calling the live backend. */
export function DemoNotice({
  kind,
  className,
  force,
}: {
  kind: keyof typeof COPY;
  className?: string;
  /** Show even in live mode (used for the synthetic sample preview). */
  force?: boolean;
}) {
  if (!IS_MOCK && !force) return null;
  return (
    <p
      role="note"
      className={cn(
        "type-small flex items-start gap-3 rounded-sm border border-amber/25 bg-amber/5 px-4 py-2.5 text-amber/90",
        className
      )}
    >
      <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-amber" />
      {COPY[kind]}
    </p>
  );
}
