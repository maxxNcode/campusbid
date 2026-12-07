import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

// daisyUI `btn` with the CampusBid theme. The variant names stay the same, so
// every caller keeps working.
const buttonVariants = cva(
  "btn font-semibold shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4.5 disabled:opacity-60",
  {
    variants: {
      variant: {
        default: "btn-primary",
        destructive: "btn-error",
        outline: "border-base-300 bg-base-100 hover:border-base-content/20 hover:bg-base-200",
        secondary: "btn-secondary",
        ghost: "btn-ghost",
        link: "btn-link px-0 text-primary",
      },
      size: {
        default: "",
        xs: "btn-xs",
        sm: "btn-sm",
        lg: "btn-lg text-base",
        icon: "btn-square",
        "icon-xs": "btn-square btn-xs",
        "icon-sm": "btn-square btn-sm",
        "icon-lg": "btn-square btn-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
