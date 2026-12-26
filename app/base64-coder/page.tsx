"use client"

import { useId, useState } from "react"
import { ArrowDownUp, X } from "lucide-react"

import {
  CopyButton,
  Notice,
  Panel,
  Segmented,
} from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

type Mode = "encode" | "decode"
type Result = { text: string; error?: undefined } | { text: ""; error: string }

function encode(text: string): Result {
  let binary = ""
  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCharCode(byte)
  }
  return { text: btoa(binary) }
}

function decode(text: string): Result {
  // Accept the URL-safe alphabet and missing padding too.
  const normalized = text
    .replace(/\s+/g, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/")
  let binary: string
  try {
    binary = atob(normalized)
  } catch {
    return {
      text: "",
      error: "This is not valid Base64. Check for missing or extra characters.",
    }
  }
  try {
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) }
  } catch {
    return {
      text: "",
      error: "This Base64 holds binary data, such as an image, not text.",
    }
  }
}

export default function Base64Coder() {
  const inputId = useId()
  const outputId = useId()
  const [mode, setMode] = useState<Mode>("encode")
  const [input, setInput] = useState("")

  const result: Result = !input.trim()
    ? { text: "" }
    : mode === "encode"
      ? encode(input)
      : decode(input)

  const swap = () => {
    setInput(result.text)
    setMode(mode === "encode" ? "decode" : "encode")
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Direction"
          value={mode}
          options={[
            { value: "encode", label: "Encode" },
            { value: "decode", label: "Decode" },
          ]}
          onChange={setMode}
          className="w-full sm:w-64"
        />
        <Button variant="outline" onClick={swap} disabled={!result.text}>
          <ArrowDownUp /> Use result as input
        </Button>
      </div>

      <div className="grid gap-4 @3xl:grid-cols-2">
        <Panel>
          <div className="mb-3 flex min-h-11 items-center justify-between">
            <label htmlFor={inputId} className="text-lg font-semibold">
              {mode === "encode" ? "Text" : "Base64"}
            </label>
            {input && (
              <Button variant="ghost" size="sm" onClick={() => setInput("")}>
                <X /> Clear
              </Button>
            )}
          </div>
          <Textarea
            id={inputId}
            value={input}
            spellCheck={false}
            placeholder={
              mode === "encode" ? "Type or paste text" : "Paste Base64 here"
            }
            onChange={(e) => setInput(e.target.value)}
            className="field-sizing-fixed h-48 resize-y font-mono wrap-anywhere sm:h-64"
          />
        </Panel>
        <Panel>
          <div className="mb-3 flex min-h-11 items-center justify-between">
            <label htmlFor={outputId} className="text-lg font-semibold">
              {mode === "encode" ? "Base64" : "Text"}
            </label>
            <CopyButton size="sm" text={result.text} />
          </div>
          {result.error ? (
            <Notice tone="error">{result.error}</Notice>
          ) : (
            <Textarea
              id={outputId}
              readOnly
              value={result.text}
              placeholder="The result appears here"
              className="field-sizing-fixed h-48 resize-y bg-muted/50 font-mono wrap-anywhere sm:h-64"
            />
          )}
        </Panel>
      </div>
    </div>
  )
}
