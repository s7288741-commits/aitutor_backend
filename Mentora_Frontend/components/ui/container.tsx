import { cn } from "@/lib/utils"

const widths = {
  page: "max-w-page", // 1360px: landing, dashboard, results
  reading: "max-w-reading", // quiz, tutor, explain-back
  prose: "max-w-prose", // long-form copy
} as const

function Container({
  size = "page",
  className,
  ...props
}: React.ComponentProps<"div"> & { size?: keyof typeof widths }) {
  return (
    <div
      className={cn("mx-auto w-full px-4 md:px-6 lg:px-8", widths[size], className)}
      {...props}
    />
  )
}

export { Container }
