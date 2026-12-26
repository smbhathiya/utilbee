"use client"

import { Fragment, useDeferredValue, useMemo, useState } from "react"
import { ArrowLeftRight, GitCompare } from "lucide-react"

import { CheckRow, EmptyState, Notice, Panel } from "@/components/tool/controls"
import { TextPane } from "@/components/tool/text-pane"
import { Button } from "@/components/ui/button"
import { compareTexts, type DiffRow } from "@/lib/diff"
import { cn } from "@/lib/utils"

const AROUND = 3 // unchanged lines shown next to a change
const MAX_ROWS = 2000

type Section =
  { type: "rows"; rows: DiffRow[] } | { type: "hidden"; rows: DiffRow[] }

/** Folds long stretches where nothing changed. */
function toSections(rows: DiffRow[]): Section[] {
  const near = new Uint8Array(rows.length)
  rows.forEach((row, i) => {
    if (row.type === "same") return
    near.fill(1, Math.max(0, i - AROUND), i + AROUND + 1)
  })
  const sections: Section[] = []
  for (let i = 0; i < rows.length;) {
    let end = i
    while (end < rows.length && near[end] === near[i]) end++
    const part = rows.slice(i, end)
    // Folding one or two lines would not save any room.
    sections.push({
      type: near[i] || part.length < 3 ? "rows" : "hidden",
      rows: part,
    })
    i = end
  }
  return sections
}

/** Very long results would slow the page down. */
function limitRows(sections: Section[]): Section[] {
  const shown: Section[] = []
  let room = MAX_ROWS
  for (const section of sections) {
    if (room <= 0) break
    if (section.type === "hidden") {
      shown.push(section)
      continue
    }
    shown.push({ type: "rows", rows: section.rows.slice(0, room) })
    room -= section.rows.length
  }
  return shown
}

function Row({ row }: { row: DiffRow }) {
  return (
    <div
      className={cn(
        "grid grid-cols-[3rem_1.25rem_minmax(0,1fr)] px-1 py-0.5",
        row.type === "removed" && "bg-red-500/10",
        row.type === "added" && "bg-emerald-500/10"
      )}
    >
      <span className="pr-3 text-right text-muted-foreground select-none">
        {row.type === "removed" ? row.left : row.right}
      </span>
      <span className="select-none" aria-hidden>
        {row.type === "removed" ? "−" : row.type === "added" ? "+" : ""}
      </span>
      <span className="wrap-anywhere whitespace-pre-wrap" dir="auto">
        {row.type === "same" ? (
          row.text
        ) : (
          <>
            <span className="sr-only">
              {row.type === "removed" ? "Removed: " : "Added: "}
            </span>
            {row.parts.map((part, i) =>
              part.changed ? (
                <mark
                  key={i}
                  className={cn(
                    "rounded-sm text-foreground",
                    row.type === "removed"
                      ? "bg-red-500/30"
                      : "bg-emerald-500/30"
                  )}
                >
                  {part.text}
                </mark>
              ) : (
                <Fragment key={i}>{part.text}</Fragment>
              )
            )}
          </>
        )}
      </span>
    </div>
  )
}

function Hidden({ rows }: { rows: DiffRow[] }) {
  const [open, setOpen] = useState(false)
  if (open) return rows.map((row, i) => <Row key={i} row={row} />)
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="block min-h-11 w-full bg-muted px-4 text-left font-sans text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
    >
      Show {rows.length} unchanged lines
    </button>
  )
}

export default function TextCompare() {
  const [before, setBefore] = useState("")
  const [after, setAfter] = useState("")
  const [ignoreCase, setIgnoreCase] = useState(false)
  const [ignoreSpaces, setIgnoreSpaces] = useState(false)

  const left = useDeferredValue(before)
  const right = useDeferredValue(after)
  const rows = useMemo(
    () => compareTexts(left, right, { ignoreCase, ignoreSpaces }),
    [left, right, ignoreCase, ignoreSpaces]
  )
  const removed = rows.filter((row) => row.type === "removed").length
  const added = rows.filter((row) => row.type === "added").length
  const sections = useMemo(() => limitRows(toSections(rows)), [rows])
  const visible = sections.reduce((sum, s) => sum + s.rows.length, 0)

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <TextPane label="Original" value={before} onChange={setBefore} />
        <TextPane label="Changed" value={after} onChange={setAfter} />
      </div>
      <div className="grid gap-3 @2xl:grid-cols-[1fr_1fr_auto]">
        <CheckRow
          label="Ignore upper and lower case"
          checked={ignoreCase}
          onChange={setIgnoreCase}
        />
        <CheckRow
          label="Ignore extra spaces"
          checked={ignoreSpaces}
          onChange={setIgnoreSpaces}
        />
        <Button
          variant="outline"
          disabled={!before && !after}
          onClick={() => {
            setBefore(after)
            setAfter(before)
          }}
        >
          <ArrowLeftRight /> Swap
        </Button>
      </div>

      {!left && !right ? (
        <EmptyState icon={GitCompare}>
          Paste a text on each side to see what changed.
        </EmptyState>
      ) : removed + added === 0 ? (
        <Notice tone="success">The two texts are the same.</Notice>
      ) : (
        <Panel title="Changes">
          <p className="mb-3 text-sm" aria-live="polite">
            {added} {added === 1 ? "line" : "lines"} added, {removed} removed.
          </p>
          <div className="overflow-hidden rounded-lg border font-mono text-sm">
            {sections.map((section, i) =>
              section.type === "hidden" ? (
                <Hidden key={i} rows={section.rows} />
              ) : (
                section.rows.map((row, n) => (
                  <Row key={`${i}-${n}`} row={row} />
                ))
              )
            )}
          </div>
          {visible < rows.length && (
            <p className="mt-3 text-sm text-muted-foreground">
              Only the first {MAX_ROWS.toLocaleString("en-US")} lines are shown.
            </p>
          )}
        </Panel>
      )}
    </div>
  )
}
