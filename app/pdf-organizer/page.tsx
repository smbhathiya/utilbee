"use client"

import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Layers,
  RotateCw,
  Trash2,
} from "lucide-react"
import { degrees, PDFDocument } from "pdf-lib"

import { Notice } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import {
  DownloadButton,
  IconAction,
  RunButton,
  sortableRow,
} from "@/components/tool/file-parts"
import { Button } from "@/components/ui/button"
import { useDragSort } from "@/hooks/use-drag-sort"
import { createId, isImageFile, isPdfFile, moveItem } from "@/lib/files"
import {
  addImagePage,
  embedImageFile,
  openPdf,
  pdfBlob,
  pdfErrorMessage,
  renderThumbnails,
} from "@/lib/pdf"
import { cn } from "@/lib/utils"

interface PageItem {
  id: string
  sourceId: string
  file: File
  isImage: boolean
  pageIndex: number
  rotation: number
  selected: boolean
  thumbnail?: string
}

export default function PDFOrganizer() {
  const [pages, setPages] = useState<PageItem[]>([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Blob | null>(null)

  const session = useRef(0) // clearing or leaving stops running previews
  const urls = useRef(new Set<string>())
  const stopPreviews = () => {
    session.current++
  }
  useEffect(() => {
    const created = urls.current
    return () => {
      stopPreviews()
      created.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  /** Any edit makes the last exported file out of date. */
  const change = (next: (pages: PageItem[]) => PageItem[]) => {
    setPages(next)
    setResult(null)
  }
  const move = (from: number, to: number) =>
    change((list) => moveItem(list, from, to))
  const patch = (id: string, update: (page: PageItem) => Partial<PageItem>) =>
    change((list) =>
      list.map((p) => (p.id === id ? { ...p, ...update(p) } : p))
    )
  const sortProps = useDragSort(move)

  const addFiles = async (files: File[]) => {
    setLoading(true)
    setError(null)
    const id = session.current
    const added: PageItem[] = []
    const previews: { sourceId: string; bytes: Uint8Array }[] = []
    const problems: string[] = []

    for (const file of files) {
      const sourceId = createId()
      const create = (pageIndex: number, isImage: boolean): PageItem => ({
        id: createId(),
        sourceId,
        file,
        isImage,
        pageIndex,
        rotation: 0,
        selected: true,
      })
      if (isPdfFile(file)) {
        try {
          const bytes = new Uint8Array(await file.arrayBuffer())
          const count = (await openPdf(bytes)).getPageCount()
          for (let i = 0; i < count; i++) added.push(create(i, false))
          previews.push({ sourceId, bytes })
        } catch (err) {
          problems.push(pdfErrorMessage(err, file.name))
        }
      } else if (isImageFile(file)) {
        const url = URL.createObjectURL(file)
        urls.current.add(url)
        added.push({ ...create(0, true), thumbnail: url })
      } else {
        problems.push(`"${file.name}" is not a PDF or an image.`)
      }
    }

    setLoading(false)
    if (session.current !== id) return
    change((list) => [...list, ...added])
    if (problems.length) setError(problems.join(" "))

    for (const { sourceId, bytes } of previews) {
      await renderThumbnails(
        bytes,
        () => session.current !== id,
        (page, thumbnail) =>
          setPages((list) =>
            list.map((p) =>
              p.sourceId === sourceId && p.pageIndex === page - 1
                ? { ...p, thumbnail }
                : p
            )
          )
      )
    }
  }

  const clear = () => {
    stopPreviews()
    change(() => [])
    setError(null)
  }

  const chosen = pages.filter((p) => p.selected)

  const exportPdf = async () => {
    setBusy(true)
    setError(null)
    let current = ""
    try {
      const output = await PDFDocument.create()
      const sources = new Map<string, PDFDocument>()
      for (const page of chosen) {
        current = page.file.name
        if (page.isImage) {
          const image = await embedImageFile(output, page.file)
          addImagePage(output, image, page.rotation)
          continue
        }
        let source = sources.get(page.sourceId)
        if (!source) {
          source = await openPdf(await page.file.arrayBuffer())
          sources.set(page.sourceId, source)
        }
        const [copy] = await output.copyPages(source, [page.pageIndex])
        copy.setRotation(
          degrees((copy.getRotation().angle + page.rotation) % 360)
        )
        output.addPage(copy)
      }
      setResult(pdfBlob(await output.save()))
    } catch (err) {
      console.error(err)
      setError(pdfErrorMessage(err, current))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Dropzone
        multiple
        loading={loading}
        compact={pages.length > 0}
        accept="application/pdf,.pdf,image/*"
        title={pages.length ? "Add more files" : "Choose PDFs or images"}
        hint="Drop files here or browse. Every page appears as a card you can arrange."
        onFiles={addFiles}
      />
      {error && (
        <Notice tone="error" onDismiss={() => setError(null)}>
          {error}
        </Notice>
      )}

      {pages.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={busy || chosen.length === pages.length}
              onClick={() =>
                change((list) => list.map((p) => ({ ...p, selected: true })))
              }
            >
              Select all
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={busy || chosen.length === 0}
              onClick={() =>
                change((list) => list.map((p) => ({ ...p, selected: false })))
              }
            >
              Select none
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={clear}
              className="ml-auto"
            >
              Remove all
            </Button>
          </div>

          <ol className="grid grid-cols-2 gap-3 @xl:grid-cols-3 @3xl:grid-cols-4 @5xl:grid-cols-5">
            {pages.map((page, i) => {
              const name = `page ${i + 1}`
              return (
                <li
                  key={page.id}
                  {...(busy ? {} : sortProps(i))}
                  className={cn(
                    "flex min-w-0 flex-col rounded-xl border-2 bg-card p-2 @lg:cursor-grab",
                    page.selected && "border-primary",
                    sortableRow
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={page.selected}
                    aria-label={`Include ${name}, from ${page.file.name}`}
                    disabled={busy}
                    onClick={() =>
                      patch(page.id, (p) => ({ selected: !p.selected }))
                    }
                    className="relative grid aspect-3/4 w-full place-items-center overflow-hidden rounded-lg bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {page.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={page.thumbnail}
                        alt=""
                        draggable={false}
                        style={{
                          rotate: `${page.rotation}deg`,
                          // A sideways page has to shrink to stay in frame.
                          scale: page.rotation % 180 ? 0.75 : 1,
                        }}
                        className={cn(
                          "size-full object-contain",
                          !page.selected && "opacity-40"
                        )}
                      />
                    ) : (
                      <FileText className="size-8 text-muted-foreground/50" />
                    )}
                    <span
                      className={cn(
                        "absolute top-2 right-2 grid size-7 place-items-center rounded-full border-2 border-input bg-card",
                        page.selected &&
                          "border-primary bg-primary text-primary-foreground"
                      )}
                    >
                      {page.selected && <Check className="size-4" />}
                    </span>
                  </button>
                  <p
                    className="mt-2 truncate px-1 text-sm"
                    title={page.file.name}
                  >
                    <span className="font-medium tabular-nums">{i + 1}.</span>{" "}
                    <span className="text-muted-foreground">
                      {page.file.name}
                      {!page.isImage && `, p. ${page.pageIndex + 1}`}
                    </span>
                  </p>
                  <div className="mt-1 grid grid-cols-4">
                    <IconAction
                      icon={ArrowLeft}
                      label={`Move ${name} earlier`}
                      disabled={i === 0 || busy}
                      onClick={() => move(i, i - 1)}
                      className="w-full min-w-0"
                    />
                    <IconAction
                      icon={ArrowRight}
                      label={`Move ${name} later`}
                      disabled={i === pages.length - 1 || busy}
                      onClick={() => move(i, i + 1)}
                      className="w-full min-w-0"
                    />
                    <IconAction
                      icon={RotateCw}
                      label={`Rotate ${name}`}
                      disabled={busy}
                      onClick={() =>
                        patch(page.id, (p) => ({
                          rotation: (p.rotation + 90) % 360,
                        }))
                      }
                      className="w-full min-w-0"
                    />
                    <IconAction
                      icon={Trash2}
                      label={`Remove ${name}`}
                      disabled={busy}
                      onClick={() =>
                        change((list) => list.filter((p) => p.id !== page.id))
                      }
                      className="w-full min-w-0"
                    />
                  </div>
                </li>
              )
            })}
          </ol>

          <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-xl border bg-popover p-3 shadow-lg @lg:flex-row @lg:items-center @lg:justify-between @lg:pl-5">
            <p className="max-@lg:text-center text-sm" aria-live="polite">
              {result
                ? "Your PDF is ready."
                : `${chosen.length} of ${pages.length} pages selected`}
            </p>
            {result ? (
              <DownloadButton
                blob={result}
                filename="organized.pdf"
                className="@lg:w-auto"
              />
            ) : (
              <RunButton
                icon={Layers}
                busy={busy}
                busyLabel="Creating PDF…"
                disabled={!chosen.length || loading}
                onClick={exportPdf}
                className="@lg:w-auto"
              >
                Create PDF
              </RunButton>
            )}
          </div>
        </>
      )}
    </div>
  )
}
