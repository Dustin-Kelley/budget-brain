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
  "value" | "onChange" | "type"
> & {
  /** Date as `yyyy-MM-dd`, the same string a native date input uses. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
  /** When omitted, Clear is available only if the field is not required. */
  clearable?: boolean
}

const DatePicker = React.forwardRef<HTMLButtonElement, DatePickerProps>(
  function DatePicker(
    {
      value,
      onChange,
      placeholder = "Pick a date",
      required = false,
      clearable,
      className,
      disabled,
      ...props
    },
    ref
  ) {
    const [open, setOpen] = React.useState(false)
    const selected = toDate(value)
    const allowClear = clearable ?? !required

    function pick(date: Date) {
      onChange(format(date, VALUE_FORMAT))
      setOpen(false)
    }

    function clear() {
      onChange("")
      setOpen(false)
    }

    let label = placeholder
    if (selected) label = format(selected, "MMM d, yyyy")

    return (
      <div className="relative w-full">
        {required ? (
          <input
            tabIndex={-1}
            className="sr-only"
            value={value}
            required
            readOnly
            onChange={() => {}}
          />
        ) : null}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              ref={ref}
              type="button"
              disabled={disabled}
              data-slot="date-picker"
              className={cn(
                "bb-field flex w-full cursor-pointer items-center justify-between gap-2 pr-3.5 pl-4 text-left data-[state=open]:border-[var(--bb-text)] disabled:cursor-not-allowed disabled:opacity-50",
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
            <div className="flex justify-end gap-1 border-t border-[var(--bb-line-2)] px-3 py-2">
              {allowClear && selected ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clear}
                >
                  Clear
                </Button>
              ) : null}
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
      </div>
    )
  }
)

export { DatePicker }