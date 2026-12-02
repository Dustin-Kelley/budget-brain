"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export type ComboboxOption = {
  value: string
  label: string
}

export type ComboboxGroup = {
  /** Heading above the options. Leave out for a plain, unlabelled block. */
  label?: string
  /** Dot shown next to the heading and the selected value. */
  color?: string
  options: ComboboxOption[]
}

type ComboboxProps = Omit<
  React.ComponentProps<"button">,
  "value" | "onChange"
> & {
  value: string
  onChange: (value: string) => void
  groups: ComboboxGroup[]
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  /** Show the search box. Turn off for short lists. */
  searchable?: boolean
}

// cmdk treats an empty string as "no value", so stand in for it.
const EMPTY = "__empty__"

function Dot({ color }: { color: string }) {
  return (
    <span
      aria-hidden
      className="size-2 flex-none rounded-full"
      style={{ background: color }}
    />
  )
}

/**
 * Pick one option from a list, with search and group headings. Looks like our
 * pill fields, opens a floating list under the trigger.
 */
function Combobox({
  value,
  onChange,
  groups,
  placeholder = "Select",
  searchPlaceholder = "Search…",
  emptyText = "No results.",
  searchable = true,
  className,
  ...props
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false)

  let selectedLabel: string | null = null
  let selectedColor: string | null = null
  for (const group of groups) {
    const match = group.options.find((option) => option.value === value)
    if (!match) continue
    selectedLabel = match.label
    selectedColor = group.color ?? null
    break
  }

  function pick(next: string) {
    onChange(next)
    setOpen(false)
  }

  return (
    // Modal so the list can scroll with the wheel when this sits in a dialog.
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          data-slot="combobox"
          className={cn(
            "bb-field flex cursor-pointer items-center justify-between gap-2 pr-3.5 pl-4 text-left data-[state=open]:border-[var(--bb-text)]",
            !selectedLabel && "text-[var(--bb-dim)]",
            className
          )}
          {...props}
        >
          <span className="flex min-w-0 items-center gap-2">
            {selectedColor && <Dot color={selectedColor} />}
            <span className="truncate">{selectedLabel ?? placeholder}</span>
          </span>
          <ChevronsUpDown className="size-4 flex-none text-[var(--bb-dim)]" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="z-[90] w-(--radix-popover-trigger-width) min-w-[240px] rounded-2xl p-0"
      >
        <Command
          filter={(_itemValue, search, keywords) => {
            const haystack = (keywords ?? []).join(" ").toLowerCase()
            if (haystack.includes(search.trim().toLowerCase())) return 1
            return 0
          }}
        >
          {searchable && <CommandInput placeholder={searchPlaceholder} />}
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            {groups.map((group, index) => {
              let heading: React.ReactNode = undefined
              if (group.label) {
                heading = (
                  <span className="flex items-center gap-2">
                    {group.color && <Dot color={group.color} />}
                    {group.label}
                  </span>
                )
              }
              return (
                <CommandGroup key={group.label ?? index} heading={heading}>
                  {group.options.map((option) => (
                    <CommandItem
                      key={option.value || EMPTY}
                      value={option.value || EMPTY}
                      keywords={[option.label, group.label ?? ""]}
                      onSelect={() => pick(option.value)}
                    >
                      <span className="truncate">{option.label}</span>
                      {option.value === value && (
                        <Check className="ml-auto" />
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export { Combobox }
