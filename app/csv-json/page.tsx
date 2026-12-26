"use client"

import { useDeferredValue, useMemo, useState } from "react"

import {
  CheckRow,
  Field,
  Notice,
  Panel,
  Segmented,
  SelectField,
} from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { TextPane } from "@/components/tool/text-pane"
import {
  csvToJson,
  detectDelimiter,
  jsonToCsv,
  type Delimiter,
} from "@/lib/csv"

const NAMES: Record<Delimiter, string> = {
  ",": "Comma",
  ";": "Semicolon",
  "\t": "Tab",
  "|": "Vertical bar",
}
const MAX_FILE = 10 * 1024 * 1024

export default function CsvJson() {
  const [mode, setMode] = useState<"csv" | "json">("csv")
  const [text, setText] = useState("")
  const [separator, setSeparator] = useState<Delimiter | "auto">("auto")
  const [header, setHeader] = useState(true)
  const [convert, setConvert] = useState(true)
  const [fileError, setFileError] = useState<string | null>(null)

  const input = useDeferredValue(text)
  const { output, error, count, delimiter } = useMemo(() => {
    const nothing = { output: "", error: null, count: 0, delimiter: null }
    if (!input.trim()) return nothing
    try {
      if (mode === "json") {
        const csv = jsonToCsv(input, separator === "auto" ? "," : separator)
        return { ...nothing, output: csv }
      }
      const found = separator === "auto" ? detectDelimiter(input) : separator
      const rows = csvToJson(input, { delimiter: found, header, convert })
      return {
        output: JSON.stringify(rows, null, 2),
        error: null,
        count: rows.length,
        delimiter: found,
      }
    } catch (err) {
      return { ...nothing, error: (err as Error).message }
    }
  }, [input, mode, separator, header, convert])

  const openFile = async ([file]: File[]) => {
    setFileError(null)
    if (file.size > MAX_FILE) {
      setFileError("This file is larger than 10 MB. Choose a smaller one.")
      return
    }
    const content = await file.text().catch(() => null)
    if (content === null || content.includes("\0")) {
      setFileError("This file is not plain text. Save it as CSV first.")
      return
    }
    if (/\.json$/i.test(file.name)) setMode("json")
    else if (/\.(csv|tsv)$/i.test(file.name)) setMode("csv")
    setText(content)
  }

  return (
    <div className="space-y-6">
      <Panel>
        <div className="grid items-start gap-5 @2xl:grid-cols-2">
          <Field label="Direction">
            <Segmented
              label="Direction"
              value={mode}
              options={[
                { value: "csv", label: "CSV to JSON" },
                { value: "json", label: "JSON to CSV" },
              ]}
              onChange={(next) => {
                // Turning around continues with the current result.
                if (next !== mode && output) setText(output)
                setMode(next)
              }}
            />
          </Field>
          <SelectField
            label="Separator"
            value={separator}
            options={[
              {
                value: "auto",
                label: mode === "csv" ? "Detect automatically" : "Standard",
              },
              ...(Object.keys(NAMES) as Delimiter[]).map((value) => ({
                value,
                label: NAMES[value],
              })),
            ]}
            onChange={setSeparator}
          />
          {mode === "csv" && (
            <>
              <CheckRow
                label="First row has the column names"
                checked={header}
                onChange={setHeader}
              />
              <CheckRow
                label="Recognize numbers and true or false"
                hint="Values like 007 stay as text."
                checked={convert}
                onChange={setConvert}
              />
            </>
          )}
        </div>
      </Panel>
      <Dropzone
        compact
        accept=".csv,.tsv,.txt,.json,text/csv,application/json"
        title="Open a file"
        hint="Or paste your data below."
        onFiles={openFile}
      />
      {fileError && (
        <Notice tone="error" onDismiss={() => setFileError(null)}>
          {fileError}
        </Notice>
      )}
      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <TextPane
          mono
          label={mode === "csv" ? "CSV" : "JSON"}
          value={text}
          onChange={setText}
          error={error}
          placeholder={
            mode === "csv" ? "name,age\nAda,36" : '[{ "name": "Ada" }]'
          }
          className="h-96"
        />
        <div>
          <TextPane
            mono
            label={mode === "csv" ? "JSON" : "CSV"}
            value={output}
            filename={mode === "csv" ? "data.json" : "data.csv"}
            className="h-96"
          />
          {delimiter && (
            <p className="mt-2 text-sm text-muted-foreground">
              {count.toLocaleString("en-US")} {count === 1 ? "row" : "rows"},
              separated by {NAMES[delimiter].toLowerCase()}.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
