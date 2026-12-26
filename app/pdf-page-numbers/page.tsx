"use client"

import { useEffect, useId, useState } from "react"
import { Loader2, Stamp as StampIcon } from "lucide-react"

import { BlobImage } from "@/components/tool/blob-image"
import {
  CheckRow,
  ColorField,
  Field,
  Notice,
  Panel,
  Segmented,
  SelectField,
  SliderField,
} from "@/components/tool/controls"
import { DownloadButton, RunButton } from "@/components/tool/file-parts"
import { PageNav } from "@/components/tool/page-nav"
import { PdfFileRow } from "@/components/tool/pdf-file-row"
import { PdfStart } from "@/components/tool/pdf-start"
import { Input } from "@/components/ui/input"
import { usePdfFile, type OpenPdf } from "@/hooks/use-pdf-file"
import { baseName } from "@/lib/files"
import {
  errorText,
  PdfPreview,
  runPdfJob,
  type NumberPosition,
  type PageNumbers,
  type PdfJob,
} from "@/lib/pdf"
import { textToStamp } from "@/lib/signature"

interface Options {
  numbers: boolean
  style: PageNumbers["style"]
  position: NumberPosition
  size: number
  start: number
  skipFirst: boolean
  watermark: boolean
  text: string
  color: string
  opacity: number
  span: number
  diagonal: boolean
}

const DEFAULTS: Options = {
  numbers: true,
  style: "n",
  position: "bottom-center",
  size: 11,
  start: 1,
  skipFirst: false,
  watermark: false,
  text: "CONFIDENTIAL",
  color: "#6B7280",
  opacity: 25,
  span: 60,
  diagonal: true,
}

const hasWatermark = (o: Options) => o.watermark && !!o.text.trim()

async function toJob(
  file: File,
  o: Options
): Promise<Extract<PdfJob, { type: "stamp" }>> {
  const picture = hasWatermark(o)
    ? await textToStamp(
        o.text.trim(),
        "700 SIZE system-ui, 'Segoe UI', Roboto, sans-serif",
        o.color
      )
    : null
  return {
    type: "stamp",
    file,
    numbers: o.numbers
      ? {
          style: o.style,
          position: o.position,
          size: o.size,
          start: o.start,
          skipFirst: o.skipFirst,
        }
      : undefined,
    watermark: picture
      ? {
          image: { name: "watermark", type: "png", data: picture.blob },
          span: o.span / 100,
          opacity: o.opacity / 100,
          diagonal: o.diagonal,
        }
      : undefined,
  }
}

function StampEditor({ pdf, onReset }: { pdf: OpenPdf; onReset: () => void }) {
  const textId = useId()
  const startId = useId()
  const { file, pageCount } = pdf
  const [options, setOptions] = useState(DEFAULTS)
  const [page, setPage] = useState(1)
  const [picture, setPicture] = useState<Blob | null>(null)
  const [drawing, setDrawing] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Blob | null>(null)

  const change = (update: Partial<Options>) => {
    setOptions({ ...options, ...update })
    setResult(null)
    setDrawing(true)
  }

  // The preview is the real result for one page, not an imitation of it.
  useEffect(() => {
    let active = true
    let preview: PdfPreview | null = null
    const timer = setTimeout(async () => {
      try {
        const job = await toJob(file, options)
        if (!active) return
        const single = await runPdfJob({ ...job, only: page })
        if (!active) return
        preview = new PdfPreview(single)
        const next = await preview.picture(1, 110, "image/jpeg")
        if (active) setPicture(next)
      } catch (err) {
        if (active) setError(errorText(err))
      } finally {
        preview?.close()
        if (active) setDrawing(false)
      }
    }, 200)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [file, options, page])

  const create = async () => {
    setBusy(true)
    setError(null)
    try {
      setResult(await runPdfJob(await toJob(file, options)))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Panel
        title="Preview"
        action={
          <PageNav
            page={page}
            pageCount={pageCount}
            onChange={(next) => {
              setPage(next)
              setDrawing(true)
            }}
          />
        }
        className="@3xl:sticky @3xl:top-20"
      >
        <div
          className="relative grid min-h-64 place-items-center rounded-lg bg-muted p-3"
          aria-busy={drawing}
        >
          {picture && (
            <BlobImage
              blob={picture}
              alt={`Preview of page ${page}`}
              className="max-h-[70dvh] max-w-full shadow-md"
            />
          )}
          {drawing && (
            <Loader2 className="absolute top-3 right-3 size-5 animate-spin text-muted-foreground" />
          )}
        </div>
      </Panel>

      <Panel>
        <PdfFileRow
          file={file}
          pageCount={pageCount}
          disabled={busy}
          onReset={onReset}
        />
        <div className="mt-5 space-y-5">
          <CheckRow
            label="Page numbers"
            checked={options.numbers}
            onChange={(numbers) => change({ numbers })}
          />
          {options.numbers && (
            <>
              <SelectField
                label="Style"
                value={options.style}
                options={[
                  { value: "n", label: "1" },
                  { value: "page-n", label: "Page 1" },
                  { value: "n-of-total", label: "1 / 10" },
                  { value: "page-n-of-total", label: "Page 1 of 10" },
                ]}
                onChange={(style) => change({ style })}
              />
              <SelectField
                label="Position"
                value={options.position}
                options={[
                  { value: "bottom-center", label: "Bottom center" },
                  { value: "bottom-right", label: "Bottom right" },
                  { value: "bottom-left", label: "Bottom left" },
                  { value: "top-center", label: "Top center" },
                  { value: "top-right", label: "Top right" },
                  { value: "top-left", label: "Top left" },
                ]}
                onChange={(position) => change({ position })}
              />
              <Field label="First number" htmlFor={startId}>
                <Input
                  id={startId}
                  type="number"
                  min={0}
                  max={99999}
                  value={options.start}
                  onChange={(e) =>
                    change({
                      start: Math.min(
                        99999,
                        Math.max(0, Math.trunc(Number(e.target.value)) || 0)
                      ),
                    })
                  }
                />
              </Field>
              <SliderField
                label="Text size"
                value={options.size}
                min={7}
                max={24}
                unit=" pt"
                onChange={(size) => change({ size })}
              />
              <CheckRow
                label="Leave out the first page"
                hint="Useful when it is a cover."
                checked={options.skipFirst}
                onChange={(skipFirst) => change({ skipFirst })}
              />
            </>
          )}
          <CheckRow
            label="Watermark"
            checked={options.watermark}
            onChange={(watermark) => change({ watermark })}
          />
          {options.watermark && (
            <>
              <Field label="Watermark text" htmlFor={textId}>
                <Input
                  id={textId}
                  value={options.text}
                  maxLength={60}
                  onChange={(e) => change({ text: e.target.value })}
                />
              </Field>
              <Segmented
                label="Direction"
                value={options.diagonal ? "diagonal" : "straight"}
                options={[
                  { value: "diagonal", label: "Diagonal" },
                  { value: "straight", label: "Straight" },
                ]}
                onChange={(next) => change({ diagonal: next === "diagonal" })}
              />
              <SliderField
                label="Width"
                value={options.span}
                min={20}
                max={90}
                unit="%"
                onChange={(span) => change({ span })}
              />
              <SliderField
                label="Strength"
                value={options.opacity}
                min={5}
                max={100}
                unit="%"
                onChange={(opacity) => change({ opacity })}
              />
              <ColorField
                label="Color"
                value={options.color}
                onChange={(color) => change({ color })}
              />
            </>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          {result ? (
            <DownloadButton
              blob={result}
              filename={`${baseName(file.name)}-stamped.pdf`}
            />
          ) : (
            <RunButton
              icon={StampIcon}
              busy={busy}
              busyLabel="Creating PDF…"
              disabled={!options.numbers && !hasWatermark(options)}
              onClick={create}
            >
              Create PDF
            </RunButton>
          )}
        </div>
      </Panel>
    </div>
  )
}

export default function PdfPageNumbers() {
  const { pdf, reading, error, choose, reset } = usePdfFile()
  if (!pdf) {
    return (
      <PdfStart
        reading={reading}
        error={error}
        hint="Drop a file here or browse, then choose what to add."
        onFiles={choose}
      />
    )
  }
  return <StampEditor pdf={pdf} onReset={reset} />
}
