"use client"

import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"

import { cn } from "@/lib/utils"

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

type Indicator = { left: number; width: number }

/**
 * Pill-shaped tab strip. A single highlight slides under whichever trigger is
 * active, so switching tabs animates instead of snapping.
 */
function TabsList({
  className,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  const listRef = React.useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = React.useState<Indicator | null>(null)
  const [animated, setAnimated] = React.useState(false)

  React.useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return

    const measure = () => {
      const active = list.querySelector<HTMLElement>(
        '[data-slot="tabs-trigger"][data-state="active"]'
      )
      if (!active) {
        setIndicator(null)
        return
      }
      const { offsetLeft: left, offsetWidth: width } = active
      setIndicator((current) => {
        if (current && current.left === left && current.width === width) {
          return current
        }
        return { left, width }
      })
    }

    measure()
    // Skip the slide on first paint so the highlight doesn't fly in.
    const frame = requestAnimationFrame(() => setAnimated(true))

    const mutations = new MutationObserver(measure)
    mutations.observe(list, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state"],
    })

    const resizes = new ResizeObserver(measure)
    resizes.observe(list)
    list
      .querySelectorAll('[data-slot="tabs-trigger"]')
      .forEach((trigger) => resizes.observe(trigger))

    return () => {
      cancelAnimationFrame(frame)
      mutations.disconnect()
      resizes.disconnect()
    }
  }, [])

  return (
    <TabsPrimitive.List
      ref={listRef}
      data-slot="tabs-list"
      className={cn(
        "bg-muted text-muted-foreground relative inline-flex h-10 w-fit max-w-full items-center justify-start gap-0.5 overflow-x-auto rounded-full border border-[var(--bb-line)] p-[3px] md:h-9",
        className
      )}
      {...props}
    >
      <span
        aria-hidden
        data-slot="tabs-indicator"
        className={cn(
          "bg-primary pointer-events-none absolute top-[3px] bottom-[3px] left-0 rounded-full shadow-sm ease-[cubic-bezier(0.32,0.72,0,1)]",
          animated
            ? "transition-[transform,width] duration-300"
            : "transition-none",
          !indicator && "opacity-0"
        )}
        style={{
          width: indicator?.width ?? 0,
          transform: `translateX(${indicator?.left ?? 0}px)`,
        }}
      />
      {children}
    </TabsPrimitive.List>
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "text-muted-foreground data-[state=active]:text-primary-foreground not-data-[state=active]:hover:text-foreground focus-visible:ring-ring/50 relative z-10 inline-flex h-full min-h-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
