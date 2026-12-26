"use client"

import { useEffect, useRef, useState } from "react"
import { CalendarDays, Download, Plus, Signature, Trash2 } from "lucide-react"

import { BlobImage } from "@/components/tool/blob-image"
import { Notice, Panel } from "@/components/tool/controls"
import { IconAction, RunButton } from "@/components/tool/file-parts"
import { MoveBox, type BoxRect } from "@/components/tool/move-box"
import { PageCanvas } from "@/components/tool/page-canvas"
import { PageNav } from "@/components/tool/page-nav"
import { PdfFileRow } from "@/components/tool/pdf-file-row"
import { PdfStart } from "@/components/tool/pdf-start"
import { SignatureDialog } from "@/components/tool/signature-dialog"
import { Button } from "@/components/ui/button"
import { usePdfFile, type OpenPdf } from "@/hooks/use-pdf-file"
import { formatLongDate, startOfToday } from "@/lib/dates"
import { baseName, createId, downloadBlob } from "@/lib/files"
import { errorText, runPdfJob, type PdfjsDocument } from "@/lib/pdf"
import { textToStamp, type Stamp } from "@/lib/signature"

interface Asset extends Stamp {
  id: string
  kind: "signature" | "date"
}

interface Placed {
  id: string
  asset: Asset
  page: number
  rect: BoxRect
}

function SignEditor({ pdf, onReset }: { pdf: OpenPdf; onReset: () => void }) {
  const { file, pageCount, preview } = pdf
  const [doc, setDoc] = useState<PdfjsDocument | null>(null)
  const [page, setPage] = useState(1)
  const [pageRatio, setPageRatio] = useState(1 / Math.SQRT2)
  const [signatures, setSignatures] = useState<Asset[]>([])
  const [placed, setPlaced] = useState<Placed[]>([])
  const [dialog, setDialog] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const surfaceRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    preview.open().then(
      (next) => active && setDoc(next),
      () =>
        active &&
        setError(
          "The page viewer could not be loaded. Check your connection, then choose the file again."
        )
    )
    return () => {
      active = false
    }
  }, [preview])

  const change = (next: (list: Placed[]) => Placed[]) => {
    setPlaced(next)
    setSaved(false)
  }

  /** Box width divided by height, in percent of the page. */
  const ratioOf = (asset: Asset) => asset.width / asset.height / pageRatio

  const place = (asset: Asset) => {
    const ratio = ratioOf(asset)
    let width = asset.kind === "date" ? 22 : 30
    let height = width / ratio
    if (height > 15) {
      height = 15
      width = height * ratio
    }
    const x = (100 - width) / 2
    // The first free spot, trying lower down before higher up.
    const others = placed.filter((p) => p.page === page).map((p) => p.rect)
    const isFree = (y: number) =>
      others.every(
        (o) =>
          x >= o.x + o.width ||
          o.x >= x + width ||
          y >= o.y + o.height ||
          o.y >= y + height
      )
    const spots = Array.from({ length: 100 }, (_, i) => (60 + i) % 100)
    const y = spots.find((spot) => spot + height <= 98 && isFree(spot)) ?? 60
    change((list) => [
      ...list,
      {
        id: createId(),
        asset,
        page,
        rect: { x, y, width, height },
      },
    ])
    surfaceRef.current?.scrollIntoView({ block: "nearest" })
  }

  const addDate = async () => {
    const stamp = await textToStamp(
      formatLongDate(startOfToday()),
      "400 SIZE system-ui, 'Segoe UI', Roboto, sans-serif",
      "#111827"
    )
    if (stamp) place({ ...stamp, id: createId(), kind: "date" })
  }

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      const assets = [...new Set(placed.map((p) => p.asset))]
      const blob = await runPdfJob({
        type: "place",
        file,
        images: assets.map((asset) => ({
          name: asset.kind,
          type: "png",
          data: asset.blob,
        })),
        items: placed.map(({ asset, page, rect }) => ({
          pageIndex: page - 1,
          image: assets.indexOf(asset),
          x: rect.x / 100,
          y: rect.y / 100,
          width: rect.width / 100,
          height: rect.height / 100,
        })),
      })
      downloadBlob(blob, `${baseName(file.name)}-signed.pdf`)
      setSaved(true)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-3">
        <PageNav page={page} pageCount={pageCount} onChange={setPage} />
        <div className="rounded-xl border bg-muted p-2 sm:p-4">
          <div
            ref={surfaceRef}
            className="relative mx-auto max-w-3xl shadow-md"
          >
            {doc ? (
              <PageCanvas
                doc={doc}
                page={page}
                onSize={setPageRatio}
                onError={() => setError("This page could not be shown.")}
              />
            ) : (
              <div className="aspect-3/4 animate-pulse bg-card" />
            )}
            {placed
              .filter((item) => item.page === page)
              .map((item) => (
                <MoveBox
                  compact
                  key={item.id}
                  rect={item.rect}
                  ratio={ratioOf(item.asset)}
                  label={item.asset.kind === "date" ? "Date" : "Signature"}
                  onChange={(rect) =>
                    change((list) =>
                      list.map((p) => (p.id === item.id ? { ...p, rect } : p))
                    )
                  }
                  onRemove={() =>
                    change((list) => list.filter((p) => p.id !== item.id))
                  }
                >
                  <BlobImage
                    blob={item.asset.blob}
                    className="pointer-events-none size-full"
                  />
                </MoveBox>
              ))}
          </div>
        </div>
      </div>

      <Panel className="@3xl:sticky @3xl:top-20">
        <PdfFileRow
          file={file}
          pageCount={pageCount}
          disabled={busy}
          onReset={onReset}
        />
        <div className="mt-5 space-y-3">
          {signatures.map((asset, i) => (
            <Button
              key={asset.id}
              variant="outline"
              disabled={!doc}
              aria-label={`Place signature ${i + 1} on page ${page}`}
              onClick={() => place(asset)}
              className="h-20 w-full bg-white p-2 hover:bg-white/90 dark:bg-white dark:hover:bg-white/90"
            >
              <BlobImage
                blob={asset.blob}
                className="max-h-full max-w-full object-contain"
              />
            </Button>
          ))}
          {signatures.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Tap a signature to place it on this page again.
            </p>
          )}
          <div className="grid gap-2">
            <Button
              variant={signatures.length ? "outline" : "default"}
              size={signatures.length ? undefined : "lg"}
              disabled={!doc}
              onClick={() => setDialog(true)}
            >
              {signatures.length ? <Plus /> : <Signature />}
              {signatures.length ? "New signature" : "Add your signature"}
            </Button>
            <Button variant="outline" disabled={!doc} onClick={addDate}>
              <CalendarDays /> Add today&apos;s date
            </Button>
          </div>
        </div>

        {placed.length > 0 && (
          <div className="mt-5 border-t pt-4">
            <h2 className="font-medium">On the document</h2>
            <ul className="mt-2 max-h-60 divide-y overflow-y-auto">
              {placed.map((item) => (
                <li key={item.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(item.page)}
                    className="min-h-11 flex-1 rounded-md text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {item.asset.kind === "date" ? "Date" : "Signature"},{" "}
                    <span className="text-muted-foreground">
                      page {item.page}
                    </span>
                  </button>
                  <IconAction
                    icon={Trash2}
                    label={`Remove ${item.asset.kind} from page ${item.page}`}
                    onClick={() =>
                      change((list) => list.filter((p) => p.id !== item.id))
                    }
                  />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 space-y-3">
          {error && <Notice tone="error">{error}</Notice>}
          {saved && (
            <Notice tone="success">Your signed PDF was downloaded.</Notice>
          )}
          <RunButton
            icon={Download}
            busy={busy}
            busyLabel="Signing…"
            disabled={!placed.length}
            onClick={save}
          >
            Download signed PDF
          </RunButton>
          <p className="text-sm text-muted-foreground">
            This adds a picture of your signature. It is not a certificate-based
            digital signature.
          </p>
        </div>
      </Panel>

      {dialog && (
        <SignatureDialog
          onClose={() => setDialog(false)}
          onCreate={(stamp) => {
            const asset: Asset = { ...stamp, id: createId(), kind: "signature" }
            setSignatures((list) => [...list, asset])
            place(asset)
            setDialog(false)
          }}
        />
      )}
    </div>
  )
}

export default function PdfSign() {
  const { pdf, reading, error, choose, reset } = usePdfFile()
  if (!pdf) {
    return (
      <PdfStart
        reading={reading}
        error={error}
        hint="Drop a file here or browse, then add your signature."
        onFiles={choose}
      />
    )
  }
  return <SignEditor pdf={pdf} onReset={reset} />
}
