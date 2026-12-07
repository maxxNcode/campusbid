import * as React from "react"

import { cn } from "@/lib/utils"

// daisyUI `textarea` with the CampusBid theme.
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "textarea field-sizing-content min-h-16 w-full text-base md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
