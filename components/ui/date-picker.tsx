"use client"

import * as React from "react"
import { format, isValid, parse } from "date-fns"
import { CalendarIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

const VALUE_FORMAT = "yyyy-MM-dd"

function toDate(value: string) {
  const parsed = parse(value, VALUE_FORMAT, new Date())
  if (!isValid(parsed)) return undefined
  return parsed
}

type DatePickerProps = Omit<
  React.ComponentProps<"button">,
  "value" | "onChange"
> & {
  /** Date as `yyyy-MM-dd`, the same string a native date input uses. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  className,
  ...props
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const selected = toDate(value)

  function pick(date: Date) {
    onChange(format(date, VALUE_FORMAT))
    setOpen(false)
  }

  let label = placeholder
  if (selected) label = format(selected, "MMM d, yyyy")

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="date-picker"
          className={cn(
            "bb-field flex cursor-pointer items-center justify-between gap-2 pr-3.5 pl-4 text-left data-[state=open]:border-[var(--bb-text)]",
            !selected && "text-[var(--bb-dim)]",
            className
          )}
          {...props}
        >
          <span className="truncate">{label}</span>
          <CalendarIcon className="size-4 flex-none text-[var(--bb-dim)]" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="z-[90] w-auto rounded-2xl p-0"
      >
        <Calendar
          mode="single"
          required
          autoFocus
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => pick(date)}
        />
        <div className="flex justify-end border-t border-[var(--bb-line-2)] px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => pick(new Date())}
          >
            Today
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export { DatePicker }
