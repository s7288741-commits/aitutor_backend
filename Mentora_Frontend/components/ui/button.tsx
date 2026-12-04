import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonCva = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg",
    "font-sans text-sm font-medium tracking-[0.01em] whitespace-nowrap select-none",
    "transition-[background-color,border-color,color,opacity,translate,scale] duration-200 ease-editorial",
    "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne",
    "active:translate-y-px active:scale-[0.985] disabled:pointer-events-none disabled:opacity-40",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        primary: "bg-ivory text-obsidian hover:bg-ivory/88",
        secondary:
          "border border-stone bg-transparent text-ivory hover:border-ash/70 hover:bg-graphite/60",
        ghost: "text-ivory/80 hover:bg-graphite/60 hover:text-ivory",
        link: "text-ivory underline decoration-stone underline-offset-4 hover:text-champagne hover:decoration-champagne",
      },
      size: {
        sm: "h-9 px-3.5",
        md: "h-11 px-5",
        lg: "h-13 px-7 text-[0.9375rem]",
        icon: "size-11",
      },
    },
    compoundVariants: [
      { variant: "link", className: "h-auto px-0 active:translate-y-0 active:scale-100" },
    ],
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
)

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonCva>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonCva({ variant, size }), className)}
      {...props}
    />
  )
}

export { Button, buttonVariants }

/** Class string for links styled as buttons. Conflicting classes are merged, so overrides win. */
function buttonVariants(props?: Parameters<typeof buttonCva>[0]) {
  return cn(buttonCva(props))
}
