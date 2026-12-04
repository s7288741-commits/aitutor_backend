import { cn } from "@/lib/utils"

/** Form field label. */
function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "inline-flex items-center gap-2 text-sm font-medium text-ivory/85 select-none",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

/** Uppercase eyebrow / metadata label (non-interactive). */
function Eyebrow({
  className,
  accent = false,
  ...props
}: React.ComponentProps<"span"> & { accent?: boolean }) {
  return (
    <span
      data-slot="eyebrow"
      className={cn("type-label", accent ? "text-champagne" : "text-ash", className)}
      {...props}
    />
  )
}

/** Helper / error text under a field. */
function FieldHint({
  className,
  tone = "muted",
  ...props
}: React.ComponentProps<"p"> & { tone?: "muted" | "error" }) {
  return (
    <p
      className={cn("type-small", tone === "error" ? "text-clay" : "text-ash", className)}
      {...props}
    />
  )
}

export { Label, Eyebrow, FieldHint }
