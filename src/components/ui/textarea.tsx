import * as React from "react"

import { cn } from "@/lib/utils"

// daisyUI `textarea` with the CampusBid theme.
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "textarea field-sizing-content min-h-16 w-full border-base-300 bg-base-100 text-base placeholder:text-base-content/45 focus:outline-primary/40 aria-invalid:border-error md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
