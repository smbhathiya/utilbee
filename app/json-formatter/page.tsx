"use client"

import { useDeferredValue, useId, useMemo, useRef, useState } from "react"
import { Braces, Download, Upload } from "lucide-react"

import {
  CopyButton,
  EmptyState,
  Notice,
  Panel,
  Segmented,
  SelectField,
} from "@/components/tool/controls"
import { JsonText, JsonTree } from "@/components/tool/json-view"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { downloadBlob, formatBytes } from "@/lib/files"
import { formatJson, parseJson } from "@/lib/json"

type View = "format" | "minify" | "tree"

const INDENTS = [
  { value: "  ", label: "2 spaces" },
  { value: "    ", label: "4 spaces" },
  { value: "\t", label: "Tabs" },
]

const SAMPLE = `{"name":"UtilBEE","active":true,"tags":["utility","web"],"owner":{"firstName":"Jane","email":"jane@example.com","avatar":null},"orders":[{"id":10482,"total":24.5,"paid":true},{"id":10483,"total":9.99,"paid":false}]}`

export default function JsonFormatter() {
  const inputId = useId()
  const fileRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const [input, setInput] = useState("")
  const [view, setView] = useState<View>("format")
  const [indent, setIndent] = useState("  ")
  const [fileError, setFileError] = useState(false)

  // Keeps typing smooth while large documents are processed.
  const text = useDeferredValue(input)
  const result = useMemo(() => (text.trim() ? parseJson(text) : null), [text])
  const output = useMemo(
    () => (result?.ok ? formatJson(text, view === "minify" ? "" : indent) : ""),
    [result, text, view, indent]
  )

  const openFile = async (file?: File) => {
    if (!file) return
    try {
      setInput((await file.text()).replace(/^\uFEFF/, ""))
      setFileError(false)
    } catch {
      setFileError(true)
    }
  }

  const goToError = () => {
    if (!result || result.ok || !result.line || !inputRef.current) return
    const before = input.split("\n").slice(0, result.line - 1)
    const start =
      before.reduce((sum, line) => sum + line.length + 1, 0) +
      (result.column ?? 1) -
      1
    inputRef.current.focus()
    inputRef.current.setSelectionRange(start, start + 1)
  }

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-2">
      <Panel>
        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
          <label htmlFor={inputId} className="text-lg font-semibold">
            Your JSON
          </label>
          <div className="flex gap-1">
            <input
              ref={fileRef}
              type="file"
              accept=".json,.txt,application/json"
              className="hidden"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                void openFile(e.target.files?.[0])
                e.target.value = "" // lets the same file be opened again
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload /> Open file
            </Button>
            {input ? (
              <Button variant="ghost" size="sm" onClick={() => setInput("")}>
                Clear
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setInput(SAMPLE)}
              >
                Try a sample
              </Button>
            )}
          </div>
        </div>
        <Textarea
          ref={inputRef}
          id={inputId}
          value={input}
          spellCheck={false}
          autoCapitalize="none"
          placeholder="Paste or type JSON"
          aria-invalid={(result && !result.ok) || undefined}
          onChange={(e) => setInput(e.target.value)}
          className="field-sizing-fixed h-56 resize-y font-mono wrap-anywhere @4xl:h-[34rem]"
        />
        <div className="mt-3 space-y-3">
          {fileError && (
            <Notice tone="error">This file could not be read.</Notice>
          )}
          {result && !result.ok && (
            <Notice tone="error">
              {result.message}
              {result.line && (
                <button
                  type="button"
                  onClick={goToError}
                  className="mt-1 block font-medium underline underline-offset-4"
                >
                  Go to line {result.line}, column {result.column}
                </button>
              )}
            </Notice>
          )}
          {result?.ok && (
            <Notice tone="success">
              Valid JSON. {formatBytes(result.stats.bytes)},{" "}
              {result.stats.keys.toLocaleString("en-US")}{" "}
              {result.stats.keys === 1 ? "key" : "keys"}, {result.stats.depth}{" "}
              {result.stats.depth === 1 ? "level" : "levels"} deep.
            </Notice>
          )}
        </div>
      </Panel>

      <Panel>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Segmented
            label="View"
            value={view}
            options={[
              { value: "format", label: "Formatted" },
              { value: "minify", label: "Minified" },
              { value: "tree", label: "Tree" },
            ]}
            onChange={setView}
            className="w-full @lg:w-auto @lg:flex-1"
          />
          {view === "format" && (
            <SelectField
              hideLabel
              label="Indent"
              value={indent}
              options={INDENTS}
              onChange={setIndent}
              className="w-full @lg:w-32"
            />
          )}
        </div>
        {result?.ok ? (
          <div
            // Focusable so the keyboard can scroll it.
            tabIndex={0}
            role="region"
            aria-label="Result"
            className="h-96 overflow-auto rounded-lg border bg-muted/40 p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 @4xl:h-[34rem]"
          >
            {view === "tree" ? (
              <JsonTree key={text} value={result.value} />
            ) : (
              <JsonText text={output} />
            )}
          </div>
        ) : (
          <EmptyState icon={Braces} className="@4xl:min-h-[34rem]">
            {result
              ? "Fix the error to see the result."
              : "The result appears here as you type."}
          </EmptyState>
        )}
        <div className="mt-3 flex gap-2">
          <CopyButton
            variant="default"
            text={output}
            label="Copy JSON"
            className="flex-1"
          />
          <Button
            variant="outline"
            className="flex-1"
            disabled={!output}
            onClick={() =>
              downloadBlob(
                new Blob([output], { type: "application/json" }),
                view === "minify" ? "minified.json" : "formatted.json"
              )
            }
          >
            <Download /> Download
          </Button>
        </div>
      </Panel>
    </div>
  )
}
