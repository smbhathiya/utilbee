"use client"

import { useDeferredValue, useMemo, useState } from "react"

import { Panel, StatList } from "@/components/tool/controls"
import { TextPane } from "@/components/tool/text-pane"
import { countText, formatDuration } from "@/lib/text"

export default function WordCounter() {
  const [text, setText] = useState("")
  const input = useDeferredValue(text)
  const counts = useMemo(() => countText(input), [input])
  const number = (n: number) => n.toLocaleString("en-US")

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
      <TextPane
        label="Your text"
        value={text}
        onChange={setText}
        placeholder="Type or paste your text."
        className="h-96 @3xl:h-[32rem]"
      />
      <div className="space-y-6 @3xl:mt-13">
        <Panel>
          <dl className="grid grid-cols-2 gap-4 border-b pb-4">
            {[
              ["Words", counts.words],
              ["Characters", counts.characters],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-3xl font-semibold tabular-nums">
                  {number(value as number)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="pt-2">
            <StatList
              items={[
                {
                  label: "Characters without spaces",
                  value: number(counts.withoutSpaces),
                },
                { label: "Sentences", value: number(counts.sentences) },
                { label: "Paragraphs", value: number(counts.paragraphs) },
                { label: "Lines", value: number(counts.lines) },
                {
                  label: "Reading time",
                  value: formatDuration(counts.words / 238),
                },
                {
                  label: "Speaking time",
                  value: formatDuration(counts.words / 140),
                },
              ]}
            />
          </div>
        </Panel>
        {counts.top.length > 0 && (
          <Panel title="Most used words">
            <StatList
              items={counts.top.map(([word, count]) => ({
                label: word,
                value: number(count),
              }))}
            />
          </Panel>
        )}
      </div>
    </div>
  )
}
