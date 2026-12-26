"use client"

import { useEffect, useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { Dialog } from "radix-ui"

import { HexIcon } from "@/components/tool/hex-icon"
import {
  ALL_TOOLS,
  matchesTool,
  TOOL_CATEGORIES,
  type ToolItem,
} from "@/lib/tools-registry"
import { cn } from "@/lib/utils"

function SearchPanel({ onSelect }: { onSelect: (tool: ToolItem) => void }) {
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState(0)
  const activeRef = useRef<HTMLLIElement>(null)
  const listId = useId()
  const results = ALL_TOOLS.filter((tool) => matchesTool(tool, query.trim()))

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" })
  }, [index])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!results.length) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setIndex((i) => (i + 1) % results.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setIndex((i) => (i - 1 + results.length) % results.length)
    } else if (e.key === "Enter" && results[index]) {
      e.preventDefault()
      onSelect(results[index])
    }
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b px-4">
        <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <input
          autoFocus
          type="text"
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={
            results[index] ? `${listId}-${results[index].id}` : undefined
          }
          aria-label="Search tools"
          placeholder="Search tools"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setIndex(0)
          }}
          onKeyDown={onKeyDown}
          className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label="Tools"
        className="min-h-0 overflow-y-auto overscroll-contain p-2"
      >
        {results.map((tool, i) => (
          <li
            key={tool.id}
            id={`${listId}-${tool.id}`}
            ref={i === index ? activeRef : undefined}
            role="option"
            aria-selected={i === index}
            onClick={() => onSelect(tool)}
            onMouseMove={() => i !== index && setIndex(i)}
            className={cn(
              "flex min-h-13 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5",
              i === index && "bg-accent"
            )}
          >
            <HexIcon
              icon={tool.icon}
              size="sm"
              toneClass={TOOL_CATEGORIES[tool.category].toneClass}
            />
            <span className="min-w-0 flex-1 truncate font-medium">
              {tool.name}
            </span>
            <span className="text-sm text-muted-foreground">
              {TOOL_CATEGORIES[tool.category].label}
            </span>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p
          role="status"
          className="px-6 pt-6 pb-10 text-center text-muted-foreground"
        >
          No tool matches “{query}”. Try “pdf”, “image” or “password”.
        </p>
      )}
    </>
  )
}

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-4 left-1/2 z-50 flex max-h-[min(36rem,80dvh)] w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 flex-col overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-2xl outline-none sm:top-[12vh]"
        >
          <Dialog.Title className="sr-only">Search tools</Dialog.Title>
          <SearchPanel
            onSelect={(tool) => {
              onOpenChange(false)
              router.push(tool.href)
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
