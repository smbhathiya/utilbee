"use client"

import { useDeferredValue, useMemo, useState } from "react"

import { CheckRow, Panel, SelectField } from "@/components/tool/controls"
import { TextPane } from "@/components/tool/text-pane"
import { cleanLines, type LineOptions } from "@/lib/text"

export default function DuplicateLines() {
  const [text, setText] = useState("")
  const [options, setOptions] = useState<LineOptions>({
    duplicates: true,
    ignoreCase: false,
    trim: true,
    empty: true,
    order: "keep",
  })
  const input = useDeferredValue(text)
  const result = useMemo(() => cleanLines(input, options), [input, options])
  const change = (update: Partial<LineOptions>) =>
    setOptions({ ...options, ...update })
  const count = (n: number) =>
    `${n.toLocaleString("en-US")} ${n === 1 ? "line" : "lines"}`

  return (
    <div className="space-y-6">
      <Panel>
        <div className="grid items-end gap-3 @xl:grid-cols-2 @3xl:grid-cols-3">
          <CheckRow
            label="Remove repeated lines"
            checked={options.duplicates}
            onChange={(duplicates) => change({ duplicates })}
          />
          <CheckRow
            label="Ignore upper and lower case"
            checked={options.ignoreCase}
            disabled={!options.duplicates}
            onChange={(ignoreCase) => change({ ignoreCase })}
          />
          <CheckRow
            label="Remove empty lines"
            checked={options.empty}
            onChange={(empty) => change({ empty })}
          />
          <CheckRow
            label="Trim spaces at both ends"
            checked={options.trim}
            onChange={(trim) => change({ trim })}
          />
          <SelectField
            label="Order"
            value={options.order}
            options={[
              { value: "keep", label: "Keep the original order" },
              { value: "az", label: "A to Z" },
              { value: "za", label: "Z to A" },
              { value: "short", label: "Shortest first" },
            ]}
            onChange={(order) => change({ order })}
          />
        </div>
      </Panel>
      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <TextPane
          label="Your list"
          value={text}
          onChange={setText}
          placeholder="One item per line."
          className="h-80"
        />
        <div>
          <TextPane
            label="Result"
            value={result.text}
            filename="list.txt"
            className="h-80"
          />
          {input && (
            <p
              className="mt-2 text-sm text-muted-foreground"
              aria-live="polite"
            >
              {count(result.before)} became {count(result.after)}.{" "}
              {result.repeated > 0 &&
                `${count(result.repeated)} ${result.repeated === 1 ? "was" : "were"} repeated.`}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
