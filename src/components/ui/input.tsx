import * as React from "react"

import { cn } from "@/lib/utils"

// daisyUI `input` with the CampusBid theme.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "input w-full min-w-0 border-base-300 bg-base-100 text-base placeholder:text-base-content/45 focus:outline-primary/40 aria-invalid:border-error md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
