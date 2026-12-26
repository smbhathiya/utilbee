"use client"

import { useDeferredValue, useMemo, useState } from "react"

import { TextPane } from "@/components/tool/text-pane"
import { CASES, type CaseId } from "@/lib/text"
import { cn } from "@/lib/utils"

export default function CaseConverter() {
  const [text, setText] = useState("")
  const [style, setStyle] = useState<CaseId>("sentence")
  const input = useDeferredValue(text)
  const output = useMemo(() => CASES[style].run(input), [input, style])

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="Letter case"
        className="grid grid-cols-2 gap-2 @xl:grid-cols-3 @3xl:grid-cols-5"
      >
        {(Object.keys(CASES) as CaseId[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={style === id}
            onClick={() => setStyle(id)}
            className={cn(
              "min-h-11 rounded-lg border bg-card px-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              style === id && "border-primary bg-primary/10 hover:bg-primary/15"
            )}
          >
            {CASES[id].label}
          </button>
        ))}
      </div>
      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <TextPane
          label="Your text"
          value={text}
          onChange={setText}
          placeholder="Type or paste your text."
        />
        <TextPane label="Result" value={output} filename="text.txt" />
      </div>
    </div>
  )
}
