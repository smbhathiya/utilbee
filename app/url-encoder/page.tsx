"use client"

import { useState } from "react"

import { CopyButton, Field, Panel, Segmented } from "@/components/tool/controls"
import { TextPane } from "@/components/tool/text-pane"
import { decodeUrl, encodeUrl, readUrl, type UrlScope } from "@/lib/url"

export default function UrlEncoder() {
  const [mode, setMode] = useState<"encode" | "decode">("encode")
  const [scope, setScope] = useState<UrlScope>("part")
  const [text, setText] = useState("")

  const result =
    mode === "encode"
      ? { value: encodeUrl(text, scope), error: null }
      : decodeUrl(text, scope)
  const link = readUrl(text)

  return (
    <div className="space-y-6">
      <Panel>
        <div className="grid gap-5 @xl:grid-cols-2">
          <Field label="Action">
            <Segmented
              label="Action"
              value={mode}
              options={[
                { value: "encode", label: "Encode" },
                { value: "decode", label: "Decode" },
              ]}
              onChange={setMode}
            />
          </Field>
          <Field
            label="Text is"
            hint={
              scope === "part"
                ? "For a value inside a link. Changes / ? & and = too."
                : "For a complete address. Keeps / ? & and = as they are."
            }
          >
            <Segmented
              label="Text is"
              value={scope}
              options={[
                { value: "part", label: "Part of a link" },
                { value: "full", label: "A full link" },
              ]}
              onChange={setScope}
            />
          </Field>
        </div>
      </Panel>
      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <TextPane
          mono
          label={mode === "encode" ? "Text to encode" : "Text to decode"}
          value={text}
          onChange={setText}
          error={result.error}
          placeholder={
            mode === "encode" ? "coffee & cake" : "coffee%20%26%20cake"
          }
          className="h-48"
        />
        <TextPane mono label="Result" value={result.value} className="h-48" />
      </div>
      {link && (
        <Panel title="What is in this link">
          <dl className="divide-y">
            {[
              ["Website", link.host],
              ["Path", link.path],
              ...(link.hash ? [["Section", link.hash]] : []),
              ...link.params,
            ].map(([name, value], i) => (
              <div
                key={i}
                className="grid gap-x-4 py-1 @xl:grid-cols-[12rem_minmax(0,1fr)_auto] @xl:items-center"
              >
                <dt className="font-medium wrap-anywhere">{name}</dt>
                <dd className="flex items-center gap-2 font-mono text-sm wrap-anywhere @xl:contents">
                  <span className="min-w-0 flex-1">
                    {value || (
                      <span className="text-muted-foreground">empty</span>
                    )}
                  </span>
                  <CopyButton
                    iconOnly
                    variant="ghost"
                    text={value}
                    label={`Copy ${name}`}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      )}
    </div>
  )
}
