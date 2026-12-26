"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Check, Download, FileText, Scissors } from "lucide-react"
import { PDFDocument } from "pdf-lib"

import { Field, Notice, Panel, Segmented } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import {
  DownloadButton,
  IconAction,
  RunButton,
} from "@/components/tool/file-parts"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  baseName,
  downloadBlob,
  downloadZip,
  formatBytes,
  isPdfFile,
} from "@/lib/files"
import { openPdf, pdfBlob, pdfErrorMessage, renderThumbnails } from "@/lib/pdf"
import { formatPageRange, parsePageRange } from "@/lib/page-range"
import { cn } from "@/lib/utils"

type Mode = "extract" | "single"

interface Output {
  name: string
  blob: Blob
}

export default function PDFSplitter() {
  const rangeId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [reading, setReading] = useState(false)
  const [mode, setMode] = useState<Mode>("extract")
  const [range, setRange] = useState("")
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState(false)
  const [zipping, setZipping] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [outputs, setOutputs] = useState<Output[]>([])

  const job = useRef(0) // a newer file or leaving the page stops old previews
  useEffect(
    () => () => {
      job.current++
    },
    []
  )

  const { pages: selected, error: rangeError } = parsePageRange(
    range,
    pageCount
  )

  const reset = () => {
    job.current++
    setFile(null)
    setRange("")
    setThumbnails({})
    setOutputs([])
    setError(null)
  }

  const chooseFile = async ([next]: File[]) => {
    reset()
    if (!isPdfFile(next)) {
      setError("Choose a PDF file.")
      return
    }
    setReading(true)
    const id = job.current
    try {
      const bytes = new Uint8Array(await next.arrayBuffer())
      const pdf = await openPdf(bytes)
      setPageCount(pdf.getPageCount())
      setFile(next)
      void renderThumbnails(
        bytes,
        () => job.current !== id,
        (page, url) => setThumbnails((prev) => ({ ...prev, [page]: url }))
      )
    } catch (err) {
      setError(pdfErrorMessage(err, next.name))
    } finally {
      setReading(false)
    }
  }

  const changeRange = (next: string) => {
    setRange(next)
    setOutputs([])
  }

  const togglePage = (page: number) =>
    changeRange(
      formatPageRange(
        selected.includes(page)
          ? selected.filter((p) => p !== page)
          : [...selected, page]
      )
    )

  const split = async () => {
    if (!file) return
    setBusy(true)
    setError(null)
    setOutputs([])
    try {
      const source = await openPdf(await file.arrayBuffer())
      const name = baseName(file.name)
      const extract = async (pages: number[]) => {
        const pdf = await PDFDocument.create()
        const copies = await pdf.copyPages(
          source,
          pages.map((p) => p - 1)
        )
        copies.forEach((page) => pdf.addPage(page))
        return pdfBlob(await pdf.save())
      }

      if (mode === "extract") {
        setOutputs([
          { name: `${name}-pages.pdf`, blob: await extract(selected) },
        ])
      } else {
        const digits = String(pageCount).length
        const list: Output[] = []
        for (let page = 1; page <= pageCount; page++) {
          list.push({
            // Leading zeros keep the files in page order in any folder.
            name: `${name}-page-${String(page).padStart(digits, "0")}.pdf`,
            blob: await extract([page]),
          })
        }
        setOutputs(list)
      }
    } catch (err) {
      console.error(err)
      setError(pdfErrorMessage(err, file.name))
    } finally {
      setBusy(false)
    }
  }

  const saveZip = async () => {
    if (!file) return
    setZipping(true)
    try {
      await downloadZip(outputs, `${baseName(file.name)}-pages.zip`)
    } catch {
      setError("The ZIP could not be created. Download the pages one by one.")
    } finally {
      setZipping(false)
    }
  }

  if (!file) {
    return (
      <div className="space-y-6">
        {error && <Notice tone="error">{error}</Notice>}
        <Dropzone
          loading={reading}
          accept="application/pdf,.pdf"
          title="Choose a PDF"
          hint="Drop a file here or browse, then pick the pages you want."
          onFiles={chooseFile}
        />
      </div>
    )
  }

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Panel
        title="Pages"
        className="max-@3xl:order-2"
        action={
          mode === "extract" && (
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => changeRange(`1-${pageCount}`)}
              >
                Select all
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={!range}
                onClick={() => changeRange("")}
              >
                Clear
              </Button>
            </div>
          )
        }
      >
        <ul className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @4xl:grid-cols-4">
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => {
            const active = mode === "single" || selected.includes(page)
            return (
              <li key={page}>
                <button
                  type="button"
                  aria-pressed={active}
                  aria-label={`Page ${page}`}
                  disabled={mode === "single"}
                  onClick={() => togglePage(page)}
                  className={cn(
                    "relative w-full rounded-lg border-2 p-2 transition-colors outline-none hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50",
                    active && "border-primary bg-primary/5 hover:border-primary"
                  )}
                >
                  <span className="grid aspect-3/4 place-items-center overflow-hidden rounded bg-muted">
                    {thumbnails[page] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbnails[page]}
                        alt=""
                        className="size-full object-contain"
                      />
                    ) : (
                      <FileText className="size-8 text-muted-foreground/50" />
                    )}
                  </span>
                  <span className="mt-2 block text-sm">{page}</span>
                  {active && (
                    <span className="absolute top-3 right-3 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-4" />
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel className="@3xl:sticky @3xl:top-20">
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-medium" title={file.name}>
                {file.name}
              </p>
              <p className="text-sm text-muted-foreground">
                {pageCount} {pageCount === 1 ? "page" : "pages"},{" "}
                {formatBytes(file.size)}
              </p>
            </div>
            <Button variant="outline" size="sm" disabled={busy} onClick={reset}>
              Change
            </Button>
          </div>
          <Segmented
            label="How to split"
            value={mode}
            options={[
              { value: "extract", label: "Pick pages" },
              { value: "single", label: "Every page" },
            ]}
            onChange={(next) => {
              setMode(next)
              setOutputs([])
            }}
          />
          {mode === "extract" ? (
            <Field
              label="Pages to keep"
              htmlFor={rangeId}
              hint="Tap pages, or type a range."
              error={rangeError}
            >
              <Input
                id={rangeId}
                value={range}
                placeholder="1-3, 5, 8-10"
                aria-invalid={!!rangeError || undefined}
                onChange={(e) => changeRange(e.target.value)}
              />
            </Field>
          ) : (
            <p className="text-sm text-muted-foreground">
              You get {pageCount} separate {pageCount === 1 ? "PDF" : "PDFs"},
              one for each page.
            </p>
          )}
          {error && <Notice tone="error">{error}</Notice>}

          {outputs.length === 0 ? (
            <RunButton
              icon={Scissors}
              busy={busy}
              busyLabel="Splitting…"
              disabled={
                mode === "extract" && (!selected.length || !!rangeError)
              }
              onClick={split}
            >
              {mode === "single"
                ? "Split PDF"
                : `Extract ${selected.length || ""} ${selected.length === 1 ? "page" : "pages"}`}
            </RunButton>
          ) : outputs.length === 1 ? (
            <DownloadButton blob={outputs[0].blob} filename={outputs[0].name} />
          ) : (
            <>
              <RunButton
                icon={Download}
                busy={zipping}
                busyLabel="Packing…"
                onClick={saveZip}
              >
                Download all as ZIP
              </RunButton>
              <ul className="max-h-72 divide-y overflow-y-auto border-t">
                {outputs.map((output, i) => (
                  <li
                    key={output.name}
                    className="flex items-center justify-between gap-2 py-1 text-sm"
                  >
                    <span>
                      Page {i + 1}{" "}
                      <span className="text-muted-foreground">
                        {formatBytes(output.blob.size)}
                      </span>
                    </span>
                    <IconAction
                      icon={Download}
                      label={`Download page ${i + 1}`}
                      onClick={() => downloadBlob(output.blob, output.name)}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </Panel>
    </div>
  )
}
