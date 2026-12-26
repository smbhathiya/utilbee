"use client"

import { useId, useRef, useState } from "react"
import { Barcode as BarcodeIcon, Download } from "lucide-react"
import Barcode from "react-barcode"

import {
  EmptyState,
  Field,
  Notice,
  Panel,
  Segmented,
} from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { downloadBlob } from "@/lib/files"
import { svgToPng } from "@/lib/image"

type Format = "CODE128" | "CODE39" | "EAN13" | "EAN8" | "UPC"

/** Retail codes end in a check digit, worked out from the digits before it. */
function checkDigit(digits: string) {
  const sum = [...digits]
    .reverse()
    .reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 3 : 1), 0)
  return String((10 - (sum % 10)) % 10)
}

function checkRetail(value: string, length: number): string | null {
  if (!/^\d+$/.test(value)) return "Use digits only."
  if (value.length === length - 1) return null
  if (value.length !== length) {
    return `Enter ${length - 1} digits, or all ${length} with the check digit. You have ${value.length}.`
  }
  const expected = checkDigit(value.slice(0, -1))
  return value.endsWith(expected)
    ? null
    : `The last digit should be ${expected}. Check the number.`
}

const FORMATS: Record<
  Format,
  {
    label: string
    hint: string
    example: string
    check: (value: string) => string | null
  }
> = {
  CODE128: {
    label: "Code 128",
    hint: "Letters, digits and symbols. The best choice for most uses.",
    example: "ITEM-20481",
    check: (v) =>
      /^[\x20-\x7e]+$/.test(v)
        ? null
        : "Code 128 supports English letters, digits and symbols only.",
  },
  CODE39: {
    label: "Code 39",
    hint: "Capital letters, digits, spaces and - . $ / + %",
    example: "PART 1042",
    check: (v) =>
      /^[A-Z0-9\-. $/+%]+$/i.test(v)
        ? null
        : "Use only letters, digits, spaces and - . $ / + %",
  },
  EAN13: {
    label: "EAN-13",
    hint: "12 digits. The 13th check digit is added for you.",
    example: "400638133393",
    check: (v) => checkRetail(v, 13),
  },
  EAN8: {
    label: "EAN-8",
    hint: "7 digits. The 8th check digit is added for you.",
    example: "9638507",
    check: (v) => checkRetail(v, 8),
  },
  UPC: {
    label: "UPC-A",
    hint: "11 digits. The 12th check digit is added for you.",
    example: "03600029145",
    check: (v) => checkRetail(v, 12),
  },
}

export default function BarcodeGenerator() {
  const id = useId()
  const previewRef = useRef<HTMLDivElement>(null)
  const [text, setText] = useState("")
  const [format, setFormat] = useState<Format>("CODE128")
  const [exportError, setExportError] = useState<string | null>(null)

  const value = text.trim()
  const spec = FORMATS[format]
  const error = value ? spec.check(value) : null
  const ready = value.length > 0 && !error

  const download = async () => {
    const svg = previewRef.current?.querySelector("svg")
    if (!svg) return
    // Export from the drawing's own size, not its on-screen size, at 4x.
    const { width, height } = svg.viewBox.baseVal
    try {
      const png = await svgToPng(svg, width * 4, height * 4, 40)
      downloadBlob(png, `barcode-${format.toLowerCase()}.png`)
      setExportError(null)
    } catch {
      setExportError("The PNG could not be created. Try a shorter value.")
    }
  }

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-2">
      <Panel>
        <div className="space-y-5">
          <Field label="Format">
            <Segmented
              label="Barcode format"
              value={format}
              options={(Object.keys(FORMATS) as Format[]).map((f) => ({
                value: f,
                label: FORMATS[f].label,
              }))}
              onChange={setFormat}
            />
          </Field>
          <Field label="Value" htmlFor={id} hint={spec.hint} error={error}>
            <Input
              id={id}
              value={text}
              maxLength={80}
              placeholder={spec.example}
              inputMode={
                format === "CODE128" || format === "CODE39" ? "text" : "numeric"
              }
              aria-invalid={!!error || undefined}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
        </div>
      </Panel>
      <Panel>
        {ready ? (
          <div
            ref={previewRef}
            className="flex min-h-48 items-center justify-center rounded-lg border bg-white p-4 [&_svg]:h-auto [&_svg]:max-w-full"
          >
            <Barcode
              value={format === "CODE39" ? value.toUpperCase() : value}
              format={format}
              background="#ffffff"
              lineColor="#000000"
              width={2}
              height={90}
              fontSize={16}
            />
          </div>
        ) : (
          <EmptyState icon={BarcodeIcon}>
            Your barcode appears here when the value is complete.
          </EmptyState>
        )}
        <Button className="mt-4 w-full" disabled={!ready} onClick={download}>
          <Download /> Download PNG
        </Button>
        {exportError && (
          <div className="mt-4">
            <Notice tone="error">{exportError}</Notice>
          </div>
        )}
      </Panel>
    </div>
  )
}
