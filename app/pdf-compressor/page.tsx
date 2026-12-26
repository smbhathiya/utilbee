"use client"

import { useState } from "react"
import { FileText, Minimize2 } from "lucide-react"
import { PDFName, PDFRef } from "pdf-lib"

import { CheckRow, Notice, Panel, StatList } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { DownloadButton, RunButton } from "@/components/tool/file-parts"
import { Button } from "@/components/ui/button"
import { baseName, formatBytes, isPdfFile } from "@/lib/files"
import { openPdf, pdfBlob, pdfErrorMessage } from "@/lib/pdf"

export default function PDFCompressor() {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState(0)
  const [reading, setReading] = useState(false)
  const [removeMetadata, setRemoveMetadata] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Blob | null>(null)

  const chooseFile = async ([next]: File[]) => {
    setError(null)
    setResult(null)
    if (!isPdfFile(next)) {
      setError("Choose a PDF file.")
      return
    }
    setReading(true)
    try {
      const pdf = await openPdf(await next.arrayBuffer())
      setPages(pdf.getPageCount())
      setFile(next)
    } catch (err) {
      setError(pdfErrorMessage(err, next.name))
    } finally {
      setReading(false)
    }
  }

  const compress = async () => {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const pdf = await openPdf(await file.arrayBuffer())
      if (removeMetadata) {
        // Details live in two places: the info dictionary and an XMP block.
        const { context, catalog } = pdf
        const xmp = catalog.get(PDFName.of("Metadata"))
        if (xmp instanceof PDFRef) context.delete(xmp)
        catalog.delete(PDFName.of("Metadata"))
        const info = context.trailerInfo.Info
        if (info instanceof PDFRef) context.delete(info)
        context.trailerInfo.Info = undefined
      }
      setResult(pdfBlob(await pdf.save({ useObjectStreams: true })))
    } catch (err) {
      console.error(err)
      setError(pdfErrorMessage(err, file.name))
    } finally {
      setBusy(false)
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
          hint="Drop a file here or browse. Images inside the PDF keep their quality, so scans shrink very little."
          onFiles={chooseFile}
        />
      </div>
    )
  }

  const saved = result ? file.size - result.size : 0
  const percent = Math.round((saved / file.size) * 100)

  return (
    <Panel className="max-w-2xl">
      <div className="flex items-center gap-3">
        <FileText className="size-6 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium" title={file.name}>
            {file.name}
          </p>
          <p className="text-sm text-muted-foreground">
            {pages} {pages === 1 ? "page" : "pages"}, {formatBytes(file.size)}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => {
            setFile(null)
            setResult(null)
            setError(null)
          }}
        >
          Change file
        </Button>
      </div>

      <div className="mt-5 space-y-5">
        <CheckRow
          label="Remove document details"
          hint="Deletes the title, author and the name of the app that made it."
          checked={removeMetadata}
          disabled={busy}
          onChange={(checked) => {
            setRemoveMetadata(checked)
            setResult(null)
          }}
        />
        {error && <Notice tone="error">{error}</Notice>}
        {result ? (
          <>
            {percent >= 1 ? (
              <Notice tone="success">
                {percent}% smaller. You saved {formatBytes(saved)}.
              </Notice>
            ) : (
              <Notice tone="info">
                This PDF is already compact, so repacking it saved almost
                nothing.{" "}
                {removeMetadata
                  ? "You can still download the copy without its document details."
                  : "Keep your original file."}
              </Notice>
            )}
            <StatList
              items={[
                { label: "Before", value: formatBytes(file.size) },
                { label: "After", value: formatBytes(result.size) },
              ]}
            />
            <DownloadButton
              blob={result}
              filename={`${baseName(file.name)}-compressed.pdf`}
            />
          </>
        ) : (
          <RunButton
            icon={Minimize2}
            busy={busy}
            busyLabel="Compressing…"
            onClick={compress}
          >
            Compress PDF
          </RunButton>
        )}
      </div>
    </Panel>
  )
}
