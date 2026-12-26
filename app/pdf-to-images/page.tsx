"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Download } from "lucide-react"

import {
  Field,
  Notice,
  Panel,
  Segmented,
  SelectField,
} from "@/components/tool/controls"
import { RunButton } from "@/components/tool/file-parts"
import { PageGrid } from "@/components/tool/page-grid"
import { PdfFileRow } from "@/components/tool/pdf-file-row"
import { PdfStart } from "@/components/tool/pdf-start"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { usePdfFile, type OpenPdf } from "@/hooks/use-pdf-file"
import { baseName, downloadBlob, downloadZip } from "@/lib/files"
import { formatPageRange, parsePageRange } from "@/lib/page-range"
import { errorText } from "@/lib/pdf"

type Format = "jpg" | "png"

const QUALITY = [
  { value: 96, label: "Small, for screens (96 dpi)" },
  { value: 150, label: "Standard (150 dpi)" },
  { value: 300, label: "Sharp, for printing (300 dpi)" },
]

function PageExporter({ pdf, onReset }: { pdf: OpenPdf; onReset: () => void }) {
  const rangeId = useId()
  const { file, pageCount, preview } = pdf
  const [range, setRange] = useState(`1-${pageCount}`)
  const [format, setFormat] = useState<Format>("jpg")
  const [dpi, setDpi] = useState(150)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(0)

  // Leaving the page stops a long export.
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const { pages, error: rangeError } = parsePageRange(range, pageCount)
  const busy = progress !== null

  const changeRange = (next: string) => {
    setRange(next)
    setSaved(0)
  }
  const toggle = (page: number) =>
    changeRange(
      formatPageRange(
        pages.includes(page)
          ? pages.filter((p) => p !== page)
          : [...pages, page]
      )
    )

  const save = async () => {
    setError(null)
    setSaved(0)
    setProgress(0)
    const digits = String(pageCount).length
    const files: { name: string; blob: Blob }[] = []
    try {
      for (const page of pages) {
        const blob = await preview.picture(
          page,
          dpi,
          format === "jpg" ? "image/jpeg" : "image/png"
        )
        if (!mounted.current) return
        files.push({
          name: `${baseName(file.name)}-page-${String(page).padStart(digits, "0")}.${format}`,
          blob,
        })
        setProgress(files.length)
      }
      if (files.length === 1) downloadBlob(files[0].blob, files[0].name)
      else await downloadZip(files, `${baseName(file.name)}-images.zip`)
      setSaved(files.length)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Panel
        title="Pages"
        action={
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => changeRange(`1-${pageCount}`)}
            >
              Select all
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy || !range}
              onClick={() => changeRange("")}
            >
              Clear
            </Button>
          </div>
        }
        className="max-@3xl:order-2"
      >
        <PageGrid
          preview={preview}
          pageCount={pageCount}
          isSelected={(page) => pages.includes(page)}
          disabled={busy}
          onToggle={toggle}
        />
      </Panel>

      <Panel className="@3xl:sticky @3xl:top-20">
        <PdfFileRow
          file={file}
          pageCount={pageCount}
          disabled={busy}
          onReset={onReset}
        />
        <div className="mt-5 space-y-5">
          <Field
            label="Pages to save"
            htmlFor={rangeId}
            hint="Tap pages, or type a range."
            error={rangeError}
          >
            <Input
              id={rangeId}
              value={range}
              placeholder="1-3, 5, 8-10"
              disabled={busy}
              aria-invalid={!!rangeError || undefined}
              onChange={(e) => changeRange(e.target.value)}
            />
          </Field>
          <Field label="Format">
            <Segmented
              label="Format"
              value={format}
              options={[
                { value: "jpg", label: "JPG" },
                { value: "png", label: "PNG" },
              ]}
              onChange={setFormat}
            />
          </Field>
          <SelectField
            label="Quality"
            value={dpi}
            options={QUALITY}
            onChange={setDpi}
          />
          {error && <Notice tone="error">{error}</Notice>}
          {saved > 0 && (
            <Notice tone="success">
              {saved === 1 ? "1 image was" : `${saved} images were`} downloaded.
            </Notice>
          )}
          <RunButton
            icon={Download}
            busy={busy}
            busyLabel={`Saving ${progress} of ${pages.length}…`}
            disabled={!pages.length || !!rangeError}
            onClick={save}
          >
            {pages.length === 1
              ? "Save 1 page"
              : `Save ${pages.length || ""} pages as ZIP`}
          </RunButton>
        </div>
      </Panel>
    </div>
  )
}

export default function PdfToImages() {
  const { pdf, reading, error, choose, reset } = usePdfFile()
  if (!pdf) {
    return (
      <PdfStart
        reading={reading}
        error={error}
        hint="Drop a file here or browse. You can pick the pages in the next step."
        onFiles={choose}
      />
    )
  }
  return <PageExporter pdf={pdf} onReset={reset} />
}
