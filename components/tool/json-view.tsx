"use client"

import { memo, useState } from "react"
import { ChevronDown, ChevronRight } from "lucide-react"

const COLORS = {
  key: "text-violet-700 dark:text-violet-300",
  string: "text-emerald-700 dark:text-emerald-400",
  number: "text-sky-700 dark:text-sky-400",
  literal: "text-amber-700 dark:text-amber-400",
}

const TOKEN =
  /("[^"\\]*(?:\\.[^"\\]*)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g

// Showing millions of characters would freeze the page and fill memory.
const DISPLAY_LIMIT = 200_000

function highlight(json: string) {
  return json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(TOKEN, (match, string?: string, colon?: string) => {
      const kind = string
        ? colon
          ? "key"
          : "string"
        : /^[tfn]/.test(match)
          ? "literal"
          : "number"
      return `<span class="${COLORS[kind]}">${string ?? match}</span>${colon ?? ""}`
    })
}

export const JsonText = memo(function JsonText({ text }: { text: string }) {
  return (
    <>
      <pre
        className="font-mono text-sm leading-relaxed whitespace-pre"
        dangerouslySetInnerHTML={{
          __html: highlight(text.slice(0, DISPLAY_LIMIT)),
        }}
      />
      {text.length > DISPLAY_LIMIT && (
        <p className="sticky left-0 mt-3 text-sm text-muted-foreground">
          Only the beginning is shown. Copy and Download include everything.
        </p>
      )}
    </>
  )
})

const PAGE = 100

function JsonNode({
  name,
  value,
  isLast,
  depth,
}: {
  name?: string
  value: unknown
  isLast: boolean
  depth: number
}) {
  const isArray = Array.isArray(value)
  const entries =
    value !== null && typeof value === "object" ? Object.entries(value) : null
  const [open, setOpen] = useState(depth < 3)
  const [shown, setShown] = useState(PAGE)

  const label = name !== undefined && (
    <>
      <span className={COLORS.key}>{JSON.stringify(name)}</span>:{" "}
    </>
  )
  const comma = isLast ? "" : ","
  const [start, end] = isArray ? ["[", "]"] : ["{", "}"]

  if (!entries || entries.length === 0) {
    const kind =
      typeof value === "string"
        ? "string"
        : typeof value === "number"
          ? "number"
          : "literal"
    return (
      <li className="py-0.5 pl-7 wrap-anywhere">
        {label}
        {entries ? (
          start + end
        ) : (
          <span className={COLORS[kind]}>{JSON.stringify(value)}</span>
        )}
        {comma}
      </li>
    )
  }

  const count = `${entries.length} ${
    isArray
      ? entries.length === 1
        ? "item"
        : "items"
      : entries.length === 1
        ? "key"
        : "keys"
  }`

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 rounded py-0.5 pr-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:min-h-10"
      >
        {open ? (
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        ) : (
          <ChevronRight className="size-4 shrink-0" aria-hidden />
        )}
        <span className="ml-1 wrap-anywhere">
          {label}
          {open ? (
            start
          ) : (
            <>
              {start}
              <span className="px-1 text-muted-foreground">{count}</span>
              {end}
              {comma}
            </>
          )}
        </span>
      </button>
      {open && (
        <>
          <ul className="ml-2 border-l pl-1 sm:pl-3">
            {entries.slice(0, shown).map(([key, child], i) => (
              <JsonNode
                key={key}
                name={isArray ? undefined : key}
                value={child}
                isLast={i === entries.length - 1}
                depth={depth + 1}
              />
            ))}
            {entries.length > shown && (
              <li className="py-1 pl-7">
                <button
                  type="button"
                  onClick={() => setShown(shown + PAGE)}
                  className="rounded font-sans text-sm font-medium text-brand underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  Show more ({entries.length - shown} left)
                </button>
              </li>
            )}
          </ul>
          <span className="pl-6">
            {end}
            {comma}
          </span>
        </>
      )}
    </li>
  )
}

export function JsonTree({ value }: { value: unknown }) {
  return (
    <ul className="font-mono text-sm leading-relaxed">
      <JsonNode value={value} isLast depth={0} />
    </ul>
  )
}
