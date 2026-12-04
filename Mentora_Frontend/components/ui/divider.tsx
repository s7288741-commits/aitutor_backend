import { cn } from "@/lib/utils"

type DividerProps = {
  orientation?: "horizontal" | "vertical"
  /** Optional centred label, e.g. a section index. */
  label?: React.ReactNode
  className?: string
}

function Divider({ orientation = "horizontal", label, className }: DividerProps) {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn("w-px self-stretch bg-stone/60", className)}
      />
    )
  }

  if (label) {
    return (
      <div
        role="separator"
        aria-orientation="horizontal"
        className={cn("flex w-full items-center gap-4", className)}
      >
        <span className="h-px flex-1 bg-stone/60" />
        <span className="type-label text-ash">{label}</span>
        <span className="h-px flex-1 bg-stone/60" />
      </div>
    )
  }

  return (
    <hr
      aria-orientation="horizontal"
      className={cn("h-px w-full border-0 bg-stone/60", className)}
    />
  )
}

export { Divider }
