import { cn } from "@/lib/utils"

const fieldBase = [
  "w-full min-w-0 rounded-sm border border-stone bg-charcoal text-[0.9375rem] text-ivory",
  "placeholder:text-ash/80 transition-[border-color,box-shadow] duration-150 ease-editorial",
  "hover:border-ash/60",
  "focus-visible:border-champagne focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-champagne/50",
  "aria-invalid:border-clay aria-invalid:ring-clay/40",
  "disabled:cursor-not-allowed disabled:opacity-50",
].join(" ")

function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldBase, "h-11 px-3.5", className)}
      {...props}
    />
  )
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldBase, "min-h-36 resize-y px-3.5 py-3 leading-relaxed", className)}
      {...props}
    />
  )
}

export { Input, Textarea, fieldBase }
