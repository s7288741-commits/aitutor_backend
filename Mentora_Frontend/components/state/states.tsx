import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function LoadingState({
  label = "Loading",
  detail,
  className,
}: {
  label?: string;
  detail?: string;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col gap-4 py-12", className)}>
      <span className="relative block h-px w-40 overflow-hidden bg-stone/70">
        <span className="absolute inset-y-0 left-0 w-1/3 animate-[loading-bar_1.6s_var(--ease-editorial)_infinite] bg-champagne" />
      </span>
      <p className="type-label text-ash">{label}</p>
      {detail && <p className="type-small max-w-prose text-ash/80">{detail}</p>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("surface border-l-2 border-l-clay p-6 md:p-8", className)}>
      <Eyebrow className="text-clay">Error</Eyebrow>
      <p className="type-h3 mt-3">{title}</p>
      {message && <p className="type-small mt-2 max-w-prose text-ash">{message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-6" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  eyebrow,
  title,
  body,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("surface p-8 md:p-10", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <p className="type-h2 mt-3">{title}</p>
      {body && <p className="type-body mt-3 max-w-prose text-ash">{body}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}
