"use client"

import { useState } from "react"

import { CopyButton, Panel } from "@/components/tool/controls"
import { Input } from "@/components/ui/input"
import { formatNumber } from "@/lib/units"

interface Calculation {
  title: string
  /** Words around the two number fields. */
  words: [before: string, between: string, after: string]
  labels: [string, string]
  start: [string, string]
  /** Returns the answer, or null when there is none. */
  run: (a: number, b: number) => { value: string; note?: string } | null
}

const money = (n: number) => formatNumber(n, 10)
const percent = (n: number) => `${formatNumber(n, 6)}%`

const CALCULATIONS: Calculation[] = [
  {
    title: "Part of a number",
    words: ["What is", "% of", "?"],
    labels: ["Percentage", "Number"],
    start: ["20", "150"],
    run: (a, b) => ({ value: money((a / 100) * b) }),
  },
  {
    title: "Share of a total",
    words: ["", "is what percent of", "?"],
    labels: ["Part", "Total"],
    start: ["30", "120"],
    run: (a, b) => (b ? { value: percent((a / b) * 100) } : null),
  },
  {
    title: "Increase or decrease",
    words: ["From", "to", ""],
    labels: ["Old value", "New value"],
    start: ["80", "100"],
    run: (a, b) => {
      if (!a) return null
      const change = ((b - a) / Math.abs(a)) * 100
      return {
        value: percent(Math.abs(change)),
        note: change > 0 ? "increase" : change < 0 ? "decrease" : "no change",
      }
    },
  },
  {
    title: "Discount",
    words: ["", "minus", "%"],
    labels: ["Price", "Discount percentage"],
    start: ["60", "25"],
    run: (a, b) => ({
      value: money(a * (1 - b / 100)),
      note: `you save ${money((a * b) / 100)}`,
    }),
  },
  {
    title: "Tax or tip",
    words: ["", "plus", "%"],
    labels: ["Amount", "Percentage to add"],
    start: ["45", "10"],
    run: (a, b) => ({
      value: money(a * (1 + b / 100)),
      note: `${money((a * b) / 100)} added`,
    }),
  },
  {
    title: "Before the discount",
    words: ["", "is the price after", "% off"],
    labels: ["Reduced price", "Discount percentage"],
    start: ["45", "25"],
    run: (a, b) =>
      b < 100
        ? { value: money(a / (1 - b / 100)), note: "original price" }
        : null,
  },
]

function Card({ title, words, labels, start, run }: Calculation) {
  const [a, setA] = useState(start[0])
  const [b, setB] = useState(start[1])
  const ready = a.trim() !== "" && b.trim() !== ""
  const answer = ready ? run(Number(a), Number(b)) : null
  const field = (
    label: string,
    value: string,
    onChange: (value: string) => void
  ) => (
    <Input
      type="number"
      inputMode="decimal"
      step="any"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-24"
    />
  )

  return (
    <Panel title={title}>
      <div className="flex flex-wrap items-center gap-2">
        {words[0] && <span>{words[0]}</span>}
        {field(labels[0], a, setA)}
        <span>{words[1]}</span>
        {field(labels[1], b, setB)}
        {words[2] && <span>{words[2]}</span>}
      </div>
      <div className="mt-4 flex min-h-11 items-center justify-between gap-3 border-t pt-3">
        <output className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          {answer ? (
            <>
              <span className="text-2xl font-semibold wrap-anywhere tabular-nums">
                {answer.value}
              </span>
              <span className="text-sm text-muted-foreground">
                {answer.note}
              </span>
            </>
          ) : (
            <span className="text-sm text-muted-foreground">
              {ready
                ? "There is no answer for these numbers."
                : "Fill in both numbers."}
            </span>
          )}
        </output>
        {answer && (
          <CopyButton
            iconOnly
            variant="ghost"
            label={`Copy result of ${title.toLowerCase()}`}
            text={answer.value.replaceAll(",", "")}
          />
        )}
      </div>
    </Panel>
  )
}

export default function PercentageCalculator() {
  return (
    <div className="grid gap-6 @2xl:grid-cols-2">
      {CALCULATIONS.map((calculation) => (
        <Card key={calculation.title} {...calculation} />
      ))}
    </div>
  )
}
