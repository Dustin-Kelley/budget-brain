import * as React from "react"

import { cn } from "@/lib/utils"

type MoneyInputProps = React.ComponentProps<"input"> & {
  /** Sizing and layout classes for the wrapper (width, flex, margin). */
  wrapperClassName?: string
}

function MoneyInput({
  className,
  wrapperClassName,
  ...props
}: MoneyInputProps) {
  return (
    <span className={cn("relative block", wrapperClassName)}>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-[var(--bb-sub)] md:text-sm"
      >
        $
      </span>
      <input
        data-slot="money-input"
        inputMode="decimal"
        className={cn("bb-field w-full pl-7", className)}
        {...props}
      />
    </span>
  )
}

export { MoneyInput }
