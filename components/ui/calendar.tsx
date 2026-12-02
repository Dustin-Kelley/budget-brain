"use client"

import * as React from "react"
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react"
import { DayPicker, type ChevronProps } from "react-day-picker"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function CalendarChevron({ orientation, className }: ChevronProps) {
  const iconClass = cn("size-4", className)
  if (orientation === "left") return <ChevronLeft className={iconClass} />
  if (orientation === "right") return <ChevronRight className={iconClass} />
  if (orientation === "up") return <ChevronUp className={iconClass} />
  return <ChevronDown className={iconClass} />
}

const navButton = cn(
  buttonVariants({ variant: "ghost", size: null }),
  "pointer-events-auto size-8 p-0 text-muted-foreground hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-40"
)

/**
 * Month grid in our design tokens: round day buttons, a black selected day,
 * and a quiet ring on today.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      data-slot="calendar"
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "relative flex flex-col",
        month: "flex flex-col gap-2",
        nav: "pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous: navButton,
        button_next: navButton,
        month_caption: "flex h-8 items-center justify-center",
        caption_label: "text-sm font-semibold",
        month_grid: "border-collapse",
        weekday:
          "size-9 p-0 text-center text-xs font-normal text-muted-foreground",
        day: cn(
          "p-0.5 text-center",
          "[&[data-today]>button]:font-semibold [&[data-today]>button]:ring-1 [&[data-today]>button]:ring-[var(--bb-line)]",
          "[&[data-outside]>button]:text-muted-foreground [&[data-outside]>button]:opacity-60",
          "[&[data-disabled]>button]:pointer-events-none [&[data-disabled]>button]:opacity-40",
          "[&[data-selected]>button]:bg-primary [&[data-selected]>button]:font-medium [&[data-selected]>button]:text-primary-foreground [&[data-selected]>button]:opacity-100 [&[data-selected]>button]:ring-0"
        ),
        day_button:
          "inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
        hidden: "invisible",
        ...classNames,
      }}
      components={{ Chevron: CalendarChevron }}
      {...props}
    />
  )
}

export { Calendar }
