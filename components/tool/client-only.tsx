"use client"

import { useHydrated } from "@/hooks/use-hydrated"

/** For tools whose first render is random or depends on today's date. */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  if (!useHydrated()) {
    return (
      <div
        role="status"
        aria-label="Loading tool"
        className="h-96 animate-pulse rounded-xl border bg-card"
      />
    )
  }
  return children
}
