"use client"

import { useEffect, useId, useRef, useState } from "react"
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Link2,
  Pencil,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { PDFString } from "pdf-lib"

import { Field, Notice, Panel, Segmented } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { IconAction, RunButton } from "@/components/tool/file-parts"
import { Modal } from "@/components/tool/modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { baseName, createId, downloadBlob, isPdfFile } from "@/lib/files"
import {
  openForPreview,
  openPdf,
  pdfBlob,
  pdfErrorMessage,
  renderThumbnail,
  type PdfjsDocument,
  type PdfjsRenderTask,
} from "@/lib/pdf"
import { cn } from "@/lib/utils"

/** Position and size as percentages of the page as shown on screen. */
interface Rect {
  x: number
  y: number
  width: number
  height: number
}

interface LinkArea extends Rect {
  id: string
  page: number // starts at 1
  url: string
}

type Drag =
  | { kind: "draw"; x: number; y: number }
  | { kind: "move"; id: string; dx: number; dy: number; moved: boolean }
  | { kind: "resize"; id: string }

const MIN_SIZE = 2
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n))

function normalizeUrl(raw: string): string | null {
  let text = raw.trim()
  if (!text) return null
  if (!/^(https?:\/\/|mailto:)/i.test(text)) {
    // "me@site.com" is an email, "site.com/@me" is a web address.
    text = /^[^\s@/:]+@[^\s@/]+$/.test(text)
      ? `mailto:${text}`
      : `https://${text}`
  }
  try {
    const url = new URL(text)
    if (url.protocol === "mailto:") {
      return /^[^\s@]+@[^\s@]+$/.test(url.pathname) ? url.href : null
    }
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".")
      ? url.href
      : null
  } catch {
    return null
  }
}

/** These characters would end or break a text string inside a PDF. */
const escapeForPdf = (url: string) =>
  url.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\\/g, "%5C")

async function addLinks(
  file: File,
  preview: PdfjsDocument,
  links: LinkArea[]
): Promise<Blob> {
  const pdf = await openPdf(await file.arrayBuffer())
  for (const link of links) {
    const page = pdf.getPage(link.page - 1)
    // The viewport knows about page rotation and cropping.
    const viewport = (await preview.getPage(link.page)).getViewport({
      scale: 1,
    })
    const toPdf = (x: number, y: number) =>
      viewport.convertToPdfPoint(
        (x / 100) * viewport.width,
        (y / 100) * viewport.height
      )
    const [ax, ay] = toPdf(link.x, link.y)
    const [bx, by] = toPdf(link.x + link.width, link.y + link.height)
    const annotation = pdf.context.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [
        Math.min(ax, bx),
        Math.min(ay, by),
        Math.max(ax, bx),
        Math.max(ay, by),
      ],
      Border: [0, 0, 0],
      A: {
        Type: "Action",
        S: "URI",
        URI: PDFString.of(escapeForPdf(link.url)),
      },
    })
    page.node.addAnnot(pdf.context.register(annotation))
  }
  return pdfBlob(await pdf.save())
}

function PageCanvas({
  doc,
  page,
  zoom,
  onError,
}: {
  doc: PdfjsDocument
  page: number
  zoom: number
  onError: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reportError = useRef(onError)
  useEffect(() => {
    reportError.current = onError
  })

  useEffect(() => {
    let cancelled = false
    let task: PdfjsRenderTask | null = null
    const draw = async () => {
      try {
        const pdfPage = await doc.getPage(page)
        const canvas = canvasRef.current
        const ctx = canvas?.getContext("2d")
        if (cancelled || !canvas || !ctx) return
        const base = pdfPage.getViewport({ scale: 1 })
        const target = clamp(
          canvas.clientWidth * Math.min(window.devicePixelRatio, 2),
          600,
          3000
        )
        const viewport = pdfPage.getViewport({ scale: target / base.width })
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        task = pdfPage.render({ canvasContext: ctx, viewport })
        await task.promise
      } catch (err) {
        if (!cancelled) {
          console.error(err)
          reportError.current()
        }
      }
    }
    void draw()
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [doc, page, zoom])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Page ${page}`}
      className="block w-full bg-white"
    />
  )
}

export default function PdfLinkEditor() {
  const urlId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [doc, setDoc] = useState<PdfjsDocument | null>(null)
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({})
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [mode, setMode] = useState<"edit" | "test">("edit")
  const [links, setLinks] = useState<LinkArea[]>([])
  const [draft, setDraft] = useState<Rect | null>(null)
  const [dialog, setDialog] = useState<{ id?: string; rect?: Rect } | null>(
    null
  )
  const [urlText, setUrlText] = useState("")
  const [urlError, setUrlError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [exported, setExported] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const overlayRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const session = useRef(0)
  const openDoc = useRef<PdfjsDocument | null>(null)

  const closeDoc = () => {
    session.current++
    void openDoc.current?.destroy()
    openDoc.current = null
  }
  useEffect(() => closeDoc, [])

  const reset = () => {
    closeDoc()
    setFile(null)
    setDoc(null)
    setThumbnails({})
    setPage(1)
    setZoom(1)
    setMode("edit")
    setLinks([])
    setExported(false)
    setError(null)
  }

  const chooseFile = async ([next]: File[]) => {
    reset()
    if (!isPdfFile(next)) {
      setError("Choose a PDF file.")
      return
    }
    const id = session.current
    setReading(true)
    try {
      const bytes = new Uint8Array(await next.arrayBuffer())
      await openPdf(bytes) // finds protected or damaged files early
      let preview: PdfjsDocument
      try {
        preview = await openForPreview(bytes)
      } catch (err) {
        console.error(err)
        setError(
          "The page viewer could not be loaded. Check your connection, then try again."
        )
        return
      }
      if (session.current !== id) {
        void preview.destroy()
        return
      }
      openDoc.current = preview
      setDoc(preview)
      setFile(next)
      void loadThumbnails(preview, id)
    } catch (err) {
      setError(pdfErrorMessage(err, next.name))
    } finally {
      setReading(false)
    }
  }

  const loadThumbnails = async (preview: PdfjsDocument, id: number) => {
    try {
      for (let n = 1; n <= preview.numPages && session.current === id; n++) {
        const url = await renderThumbnail(preview, n, 120)
        if (session.current === id) {
          setThumbnails((prev) => ({ ...prev, [n]: url }))
        }
      }
    } catch (err) {
      if (session.current === id) console.warn("Thumbnails failed:", err)
    }
  }

  const changeLinks = (next: (links: LinkArea[]) => LinkArea[]) => {
    setLinks(next)
    setExported(false)
  }
  const patchLink = (id: string, update: (link: LinkArea) => Partial<Rect>) =>
    changeLinks((list) =>
      list.map((l) => (l.id === id ? { ...l, ...update(l) } : l))
    )
  const moveTo = (link: LinkArea, x: number, y: number) => ({
    x: clamp(x, 0, 100 - link.width),
    y: clamp(y, 0, 100 - link.height),
  })
  const resizeTo = (link: LinkArea, width: number, height: number) => ({
    width: clamp(width, MIN_SIZE, 100 - link.x),
    height: clamp(height, MIN_SIZE / 2, 100 - link.y),
  })

  const openDialog = (target: { id?: string; rect?: Rect }, url = "") => {
    setDialog(target)
    setUrlText(url)
    setUrlError(null)
  }
  const editLink = (link: LinkArea) => openDialog({ id: link.id }, link.url)

  const saveLink = (e: React.FormEvent) => {
    e.preventDefault()
    const url = normalizeUrl(urlText)
    if (!url) {
      setUrlError("Enter a web address such as example.com, or an email.")
      return
    }
    const rect = dialog?.rect
    if (rect) {
      changeLinks((list) => [...list, { id: createId(), page, url, ...rect }])
    } else {
      changeLinks((list) =>
        list.map((l) => (l.id === dialog?.id ? { ...l, url } : l))
      )
    }
    setDialog(null)
  }

  // Drawing, moving and resizing all run on the overlay, which keeps
  // receiving the pointer even when it leaves the area being dragged.
  const pointAt = (e: React.PointerEvent) => {
    const box = overlayRef.current!.getBoundingClientRect()
    return {
      x: clamp(((e.clientX - box.left) / box.width) * 100, 0, 100),
      y: clamp(((e.clientY - box.top) / box.height) * 100, 0, 100),
    }
  }
  const startDrag = (e: React.PointerEvent, next: Drag) => {
    if (e.button !== 0) return
    e.stopPropagation()
    drag.current = next
    overlayRef.current?.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const current = drag.current
    if (!current) return
    const { x, y } = pointAt(e)
    if (current.kind === "draw") {
      setDraft({
        x: Math.min(current.x, x),
        y: Math.min(current.y, y),
        width: Math.abs(x - current.x),
        height: Math.abs(y - current.y),
      })
    } else if (current.kind === "move") {
      if (!current.moved) {
        const link = links.find((l) => l.id === current.id)
        // Ignore the small shake of a tap.
        if (
          link &&
          Math.hypot(x - current.dx - link.x, y - current.dy - link.y) < 1
        ) {
          return
        }
        current.moved = true
      }
      patchLink(current.id, (l) => moveTo(l, x - current.dx, y - current.dy))
    } else {
      patchLink(current.id, (l) => resizeTo(l, x - l.x, y - l.y))
    }
  }
  const onPointerUp = () => {
    const current = drag.current
    drag.current = null
    if (current?.kind === "move" && !current.moved) {
      const link = links.find((l) => l.id === current.id)
      if (link) editLink(link)
    }
    if (draft && draft.width >= MIN_SIZE && draft.height >= MIN_SIZE / 2) {
      openDialog({ rect: draft })
    }
    setDraft(null)
  }
  const onAreaKeyDown = (e: React.KeyboardEvent, link: LinkArea) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      editLink(link)
      return
    }
    if (e.key === "Delete") {
      changeLinks((list) => list.filter((l) => l.id !== link.id))
      return
    }
    const step = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key]
    if (!step) return
    e.preventDefault()
    patchLink(link.id, (l) =>
      e.shiftKey
        ? resizeTo(l, l.width + step[0], l.height + step[1])
        : moveTo(l, l.x + step[0], l.y + step[1])
    )
  }

  const exportPdf = async () => {
    if (!file || !doc) return
    setBusy(true)
    setError(null)
    try {
      const blob = await addLinks(file, doc, links)
      downloadBlob(blob, `${baseName(file.name)}-linked.pdf`)
      setExported(true)
    } catch (err) {
      console.error(err)
      setError(pdfErrorMessage(err, file.name))
    } finally {
      setBusy(false)
    }
  }

  if (!file || !doc) {
    return (
      <div className="space-y-6">
        {error && <Notice tone="error">{error}</Notice>}
        <Dropzone
          loading={reading}
          accept="application/pdf,.pdf"
          title="Choose a PDF"
          hint="Drop a file here or browse, then draw a box wherever you want a link."
          onFiles={chooseFile}
        />
      </div>
    )
  }

  const pageLinks = links.filter((l) => l.page === page)
  const boxStyle = (r: Rect) => ({
    left: `${r.x}%`,
    top: `${r.y}%`,
    width: `${r.width}%`,
    height: `${r.height}%`,
  })

  return (
    <div className="space-y-4">
      {error && (
        <Notice tone="error" onDismiss={() => setError(null)}>
          {error}
        </Notice>
      )}
      <div className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Segmented
              label="Mode"
              value={mode}
              options={[
                { value: "edit", label: "Edit links" },
                { value: "test", label: "Test links" },
              ]}
              onChange={setMode}
              className="w-full @lg:w-60"
            />
            <div className="flex items-center">
              <IconAction
                icon={ChevronLeft}
                label="Previous page"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              />
              <span className="px-1 text-sm tabular-nums" aria-live="polite">
                Page {page} of {doc.numPages}
              </span>
              <IconAction
                icon={ChevronRight}
                label="Next page"
                disabled={page === doc.numPages}
                onClick={() => setPage(page + 1)}
              />
            </div>
            <div className="flex items-center">
              <IconAction
                icon={ZoomOut}
                label="Zoom out"
                disabled={zoom <= 0.5}
                onClick={() => setZoom(zoom - 0.25)}
              />
              <span className="w-12 text-center text-sm tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <IconAction
                icon={ZoomIn}
                label="Zoom in"
                disabled={zoom >= 3}
                onClick={() => setZoom(zoom + 0.25)}
              />
            </div>
          </div>

          <div className="max-h-[80dvh] overflow-auto rounded-xl border bg-muted p-2 sm:p-4">
            <div
              className="relative mx-auto shadow-md"
              style={{ width: `${zoom * 100}%` }}
            >
              <PageCanvas
                doc={doc}
                page={page}
                zoom={zoom}
                onError={() => setError("This page could not be shown.")}
              />
              <div
                ref={overlayRef}
                onPointerDown={(e) => {
                  if (mode === "edit") {
                    startDrag(e, { kind: "draw", ...pointAt(e) })
                  }
                }}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                  drag.current = null
                  setDraft(null)
                }}
                className={cn(
                  "absolute inset-0",
                  mode === "edit" && "cursor-crosshair touch-none"
                )}
              >
                {pageLinks.map((link) =>
                  mode === "test" ? (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={link.url}
                      title={link.url}
                      style={boxStyle(link)}
                      className="absolute rounded-sm bg-sky-500/15 ring-2 ring-sky-600 hover:bg-sky-500/30"
                    />
                  ) : (
                    <div
                      key={link.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Link to ${link.url}. Enter edits, arrow keys move, Shift and arrow keys resize, Delete removes.`}
                      title={link.url}
                      style={boxStyle(link)}
                      onKeyDown={(e) => onAreaKeyDown(e, link)}
                      onPointerDown={(e) => {
                        const { x, y } = pointAt(e)
                        startDrag(e, {
                          kind: "move",
                          id: link.id,
                          dx: x - link.x,
                          dy: y - link.y,
                          moved: false,
                        })
                      }}
                      className="absolute cursor-move rounded-sm bg-rose-500/20 ring-2 ring-rose-600 outline-none focus-visible:ring-4"
                    >
                      <span
                        aria-hidden
                        onPointerDown={(e) =>
                          startDrag(e, { kind: "resize", id: link.id })
                        }
                        // The padding makes the small dot easy to grab.
                        className="absolute -right-4 -bottom-4 grid size-8 cursor-nwse-resize place-items-center"
                      >
                        <span className="size-3.5 rounded-full border-2 border-white bg-rose-600" />
                      </span>
                    </div>
                  )
                )}
                {draft && (
                  <div
                    style={boxStyle(draft)}
                    className="pointer-events-none absolute border-2 border-dashed border-rose-600 bg-rose-500/15"
                  />
                )}
              </div>
            </div>
          </div>

          {doc.numPages > 1 && (
            <ul className="flex gap-2 overflow-x-auto p-1">
              {Array.from({ length: doc.numPages }, (_, i) => i + 1).map(
                (n) => (
                  <li key={n} className="shrink-0">
                    <button
                      type="button"
                      aria-label={`Go to page ${n}`}
                      aria-current={n === page ? "page" : undefined}
                      onClick={() => setPage(n)}
                      className={cn(
                        "w-16 rounded-md border-2 p-1 text-sm tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        n === page && "border-primary"
                      )}
                    >
                      <span className="block aspect-3/4 overflow-hidden rounded-sm bg-muted">
                        {thumbnails[n] && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbnails[n]}
                            alt=""
                            className="size-full object-contain"
                          />
                        )}
                      </span>
                      {n}
                    </button>
                  </li>
                )
              )}
            </ul>
          )}
        </div>

        <Panel className="@4xl:sticky @4xl:top-20">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate font-medium" title={file.name}>
              {file.name}
            </p>
            <Button variant="outline" size="sm" disabled={busy} onClick={reset}>
              Change
            </Button>
          </div>
          <div className="mt-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Links ({links.length})</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setMode("edit")
                openDialog({ rect: { x: 30, y: 45, width: 40, height: 6 } })
              }}
            >
              <Plus /> Add link
            </Button>
          </div>
          {links.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Draw a box on the page, or use Add link and move the box into
              place.
            </p>
          ) : (
            <ul className="mt-3 max-h-80 divide-y overflow-y-auto">
              {links.map((link) => (
                <li key={link.id} className="flex items-center gap-1 py-1">
                  <button
                    type="button"
                    onClick={() => setPage(link.page)}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-md text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Link2 className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block truncate" title={link.url}>
                        {link.url.replace(/^(https?:\/\/|mailto:)/, "")}
                      </span>
                      <span className="block text-muted-foreground">
                        Page {link.page}
                      </span>
                    </span>
                  </button>
                  <IconAction
                    icon={Pencil}
                    label={`Edit link to ${link.url}`}
                    onClick={() => editLink(link)}
                  />
                  <IconAction
                    icon={Trash2}
                    label={`Remove link to ${link.url}`}
                    onClick={() =>
                      changeLinks((list) =>
                        list.filter((l) => l.id !== link.id)
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 space-y-3">
            {exported && (
              <Notice tone="success">Your PDF was downloaded.</Notice>
            )}
            <RunButton
              icon={Download}
              busy={busy}
              busyLabel="Adding links…"
              disabled={!links.length}
              onClick={exportPdf}
            >
              Download PDF
            </RunButton>
          </div>
        </Panel>
      </div>

      <Modal
        open={!!dialog}
        title={dialog?.rect ? "Add link" : "Edit link"}
        onClose={() => setDialog(null)}
      >
        <form onSubmit={saveLink} noValidate className="space-y-5">
          <Field label="Web address or email" htmlFor={urlId} error={urlError}>
            <Input
              id={urlId}
              autoFocus
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="example.com"
              value={urlText}
              aria-invalid={!!urlError || undefined}
              onChange={(e) => {
                setUrlText(e.target.value)
                setUrlError(null)
              }}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialog(null)}
            >
              Cancel
            </Button>
            <Button type="submit">Save link</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
