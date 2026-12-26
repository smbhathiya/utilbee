"use client"

import { useState } from "react"
import { RefreshCw } from "lucide-react"

import { ClientOnly } from "@/components/tool/client-only"
import { CopyButton, Panel, Segmented } from "@/components/tool/controls"
import { Button } from "@/components/ui/button"

const COUNTS = [1, 5, 10, 20, 50].map((n) => ({ value: n, label: String(n) }))

const createIds = (count: number) =>
  Array.from({ length: count }, () => crypto.randomUUID())

function UuidGenerator() {
  const [count, setCount] = useState(5)
  const [ids, setIds] = useState(() => createIds(5))

  return (
    <Panel className="max-w-3xl">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full space-y-2 sm:w-auto sm:flex-1">
          <p className="text-sm font-medium">How many</p>
          <Segmented
            label="How many"
            value={count}
            options={COUNTS}
            onChange={(next) => {
              setCount(next)
              setIds(createIds(next))
            }}
          />
        </div>
        <Button
          onClick={() => setIds(createIds(count))}
          className="flex-1 sm:h-12 sm:flex-none"
        >
          <RefreshCw /> Generate
        </Button>
        <CopyButton
          text={ids.join("\n")}
          label="Copy all"
          className="flex-1 sm:h-12 sm:flex-none"
        />
      </div>
      <ul className="mt-6 divide-y border-t">
        {ids.map((id) => (
          <li
            key={id}
            className="flex items-center justify-between gap-3 py-1.5"
          >
            <code className="min-w-0 font-mono text-sm break-all">{id}</code>
            <CopyButton text={id} iconOnly label="Copy UUID" variant="ghost" />
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export default function Page() {
  return (
    <ClientOnly>
      <UuidGenerator />
    </ClientOnly>
  )
}
