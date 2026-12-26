"use client"

import { useState } from "react"
import Link from "next/link"
import { Search, SearchX, Star, X } from "lucide-react"

import { Honeycomb } from "@/components/honeycomb"
import { FavoriteButton } from "@/components/tool/favorite-button"
import { HexIcon } from "@/components/tool/hex-icon"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useFavorites } from "@/hooks/use-favorites"
import {
  ALL_TOOLS,
  CATEGORY_IDS,
  matchesTool,
  TOOL_CATEGORIES,
  type ToolCategoryId,
  type ToolItem,
} from "@/lib/tools-registry"
import { cn } from "@/lib/utils"

type Filter = "all" | "favorites" | ToolCategoryId

function ToolRow({ tool }: { tool: ToolItem }) {
  return (
    // The link covers the row; the star sits above it as its own button.
    <li className="group relative flex items-start gap-3 rounded-xl border bg-card p-3 transition-colors hover:border-input hover:bg-muted/50 has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50 sm:p-4">
      <HexIcon
        icon={tool.icon}
        toneClass={TOOL_CATEGORIES[tool.category].toneClass}
      />
      <div className="min-w-0 flex-1 pt-0.5">
        <h3 className="font-medium">
          <Link
            href={tool.href}
            className="outline-none after:absolute after:inset-0 after:rounded-xl"
          >
            {tool.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {tool.description}
        </p>
      </div>
      <FavoriteButton
        toolId={tool.id}
        toolName={tool.name}
        className="relative -m-1"
      />
    </li>
  )
}

export default function Home() {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("all")
  const { favorites } = useFavorites()

  const search = query.trim()
  // Removing the last favorite must not leave an empty, tab-less view.
  const active = filter === "favorites" && !favorites.length ? "all" : filter

  const visible = ALL_TOOLS.filter(
    (tool) =>
      matchesTool(tool, search) &&
      (active === "all" ||
        (active === "favorites"
          ? favorites.includes(tool.id)
          : tool.category === active))
  )

  const sections =
    active === "favorites"
      ? [
          {
            id: "favorites",
            label: "Favorites",
            description: "Tools you starred on this device.",
            tools: visible,
          },
        ]
      : CATEGORY_IDS.map((id) => ({
          id,
          label: TOOL_CATEGORIES[id].label,
          description: TOOL_CATEGORIES[id].description,
          tools: visible.filter((tool) => tool.category === id),
        }))

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: ALL_TOOLS.length },
    ...(favorites.length
      ? [
          {
            id: "favorites" as const,
            label: "Favorites",
            count: ALL_TOOLS.filter((t) => favorites.includes(t.id)).length,
          },
        ]
      : []),
    ...CATEGORY_IDS.map((id) => ({
      id,
      label: TOOL_CATEGORIES[id].label,
      count: ALL_TOOLS.filter((tool) => tool.category === id).length,
    })),
  ]

  return (
    <div className="@container">
      <section className="grid items-center gap-10 @5xl:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h1 className="max-w-[15ch] text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl">
            Small tools for everyday jobs
          </h1>
          <p className="mt-4 max-w-[46ch] text-lg text-muted-foreground">
            Merge a PDF, shrink a photo, make a QR code. Everything runs in your
            browser, so your files never leave your device.
          </p>
          <div role="search" className="relative mt-6 max-w-lg">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="text"
              enterKeyHint="search"
              aria-label="Search tools"
              placeholder="What do you need to do?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-13 rounded-xl pr-12 pl-12 text-base md:text-base"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            )}
          </div>
        </div>
        <div className="hidden @5xl:block">
          <Honeycomb query={search} />
        </div>
      </section>

      <div
        role="group"
        aria-label="Filter by category"
        className="-mx-4 mt-8 no-scrollbar flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {filters.map(({ id, label, count }) => (
          <button
            key={id}
            type="button"
            aria-pressed={active === id}
            onClick={() => setFilter(id)}
            className={cn(
              "flex h-11 shrink-0 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium transition-colors outline-none hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50",
              active === id &&
                "border-primary bg-primary text-primary-foreground hover:border-primary"
            )}
          >
            {id === "favorites" && <Star className="size-4" aria-hidden />}
            {label}
            <span
              className={cn(
                "tabular-nums",
                active !== id && "text-muted-foreground"
              )}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-8 space-y-10" aria-live="polite">
        {sections
          .filter((section) => section.tools.length > 0)
          .map((section) => (
            <section
              key={section.id}
              className="grid gap-4 @4xl:grid-cols-[11rem_minmax(0,1fr)] @4xl:gap-8"
            >
              <div>
                <h2 className="text-xl font-semibold">{section.label}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {section.description}
                </p>
              </div>
              <ul className="grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3">
                {section.tools.map((tool) => (
                  <ToolRow key={tool.id} tool={tool} />
                ))}
              </ul>
            </section>
          ))}

        {visible.length === 0 && (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed py-16 text-center">
            <SearchX className="size-8 text-muted-foreground" aria-hidden />
            <p className="px-4">
              {active === "all"
                ? `No tool matches “${search}”.`
                : `No tool matches “${search}” in this category.`}
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setQuery("")
                setFilter("all")
              }}
            >
              Show all tools
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
