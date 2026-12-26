"use client"

import { useEffect, useId, useState } from "react"

import { CopyButton, Field, Panel } from "@/components/tool/controls"
import { Textarea } from "@/components/ui/textarea"

const ALGORITHMS = ["SHA-1", "SHA-256", "SHA-512"] as const

async function digest(algorithm: string, text: string) {
  const buffer = await crypto.subtle.digest(
    algorithm,
    new TextEncoder().encode(text)
  )
  return Array.from(new Uint8Array(buffer), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("")
}

export default function HashGenerator() {
  const id = useId()
  const [input, setInput] = useState("")
  const [result, setResult] = useState<{ input: string; hashes: string[] }>({
    input: "",
    hashes: [],
  })

  useEffect(() => {
    if (!input) return
    let active = true
    Promise.all(ALGORITHMS.map((name) => digest(name, input))).then(
      (hashes) => active && setResult({ input, hashes })
    )
    return () => {
      active = false
    }
  }, [input])

  // Never show a hash that belongs to earlier text.
  const hashes = input && result.input === input ? result.hashes : []

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 @3xl:grid-cols-[2fr_3fr]">
        <Panel>
          <Field
            label="Text"
            htmlFor={id}
            hint="Spaces and line breaks change the hash."
          >
            <Textarea
              id={id}
              value={input}
              spellCheck={false}
              placeholder="Type or paste text"
              onChange={(e) => setInput(e.target.value)}
              className="field-sizing-fixed h-40 resize-y font-mono sm:h-56"
            />
          </Field>
        </Panel>
        <Panel>
          <dl className="divide-y">
            {ALGORITHMS.map((name, i) => (
              <div key={name} className="py-4 first:pt-0 last:pb-0">
                <dt className="flex min-h-11 items-center justify-between font-medium">
                  {name}
                  <CopyButton
                    size="sm"
                    text={hashes[i] ?? ""}
                    aria-label={`Copy ${name} hash`}
                  />
                </dt>
                <dd className="mt-2 min-h-10 font-mono text-sm break-all text-muted-foreground">
                  {hashes[i] ?? "Waiting for text"}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
      <p className="max-w-[75ch] text-sm text-muted-foreground">
        SHA-1 is only here for older systems. Use SHA-256 or SHA-512 when
        security matters, and never use a plain hash to store passwords.
      </p>
    </div>
  )
}
