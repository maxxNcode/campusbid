import * as React from "react"

import { cn } from "@/lib/utils"

// daisyUI `input` with the CampusBid theme.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "input w-full min-w-0 text-base md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Input }
