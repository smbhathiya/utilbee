"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowUp, FileImage, RotateCw, Trash2 } from "lucide-react"
import { PageSizes, PDFDocument } from "pdf-lib"

import { Notice, Panel, SelectField } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import {
  DownloadButton,
  IconAction,
  RunButton,
  sortableRow,
} from "@/components/tool/file-parts"
import { Button } from "@/components/ui/button"
import { useDragSort } from "@/hooks/use-drag-sort"
import { createId, formatBytes, isImageFile, moveItem } from "@/lib/files"
import { imageSize, loadImage } from "@/lib/image"
import { addImagePage, embedImageFile, pdfBlob } from "@/lib/pdf"
import { cn } from "@/lib/utils"

interface Item {
  id: string
  file: File
  url: string
  rotation: number
  width: number
  height: number
}

const A4 = PageSizes.A4 as [number, number]
const PAGE_SIZES: Record<
  "fit" | "portrait" | "landscape",
  { label: string; size?: [number, number] }
> = {
  fit: { label: "Same as each image" },
  portrait: { label: "A4 portrait", size: A4 },
  landscape: { label: "A4 landscape", size: [A4[1], A4[0]] },
}

export default function ImageToPDF() {
  const [items, setItems] = useState<Item[]>([])
  const [pageSize, setPageSize] = useState<keyof typeof PAGE_SIZES>("fit")
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  const urls = useRef(new Set<string>())
  useEffect(() => {
    const created = urls.current
    return () => created.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const change = (next: (items: Item[]) => Item[]) => {
    setItems(next)
    setResult(null)
    setError(null)
  }
  const move = (from: number, to: number) =>
    change((list) => moveItem(list, from, to))
  const sortProps = useDragSort(move)

  const addFiles = async (files: File[]) => {
    setLoading(true)
    const added: Item[] = []
    const failed: string[] = []
    for (const file of files) {
      const url = URL.createObjectURL(file)
      try {
        if (!isImageFile(file)) throw new Error("Not an image")
        const size = imageSize(await loadImage(url))
        urls.current.add(url)
        added.push({ id: createId(), file, url, rotation: 0, ...size })
      } catch {
        URL.revokeObjectURL(url)
        failed.push(file.name)
      }
    }
    change((list) => [...list, ...added])
    setLoading(false)
    if (failed.length) setError(`Could not read: ${failed.join(", ")}`)
  }

  const convert = async () => {
    setBusy(true)
    setError(null)
    let current = ""
    try {
      const pdf = await PDFDocument.create()
      for (const item of items) {
        current = item.file.name
        const image = await embedImageFile(pdf, item.file)
        addImagePage(pdf, image, item.rotation, PAGE_SIZES[pageSize].size)
      }
      setResult(pdfBlob(await pdf.save()))
    } catch (err) {
      console.error(err)
      setError(`"${current}" could not be added. Remove it and try again.`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Dropzone
        multiple
        loading={loading}
        compact={items.length > 0}
        accept="image/*"
        title={items.length ? "Add more images" : "Choose images"}
        hint="Drop images here or browse. Each image becomes one page."
        onFiles={addFiles}
      />
      {error && (
        <Notice tone="error" onDismiss={() => setError(null)}>
          {error}
        </Notice>
      )}

      {items.length > 0 && (
        <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
          <Panel
            title="Pages, in order"
            action={
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => change(() => [])}
              >
                Remove all
              </Button>
            }
          >
            <ol className="space-y-2">
              {items.map((item, i) => (
                <li
                  key={item.id}
                  {...(busy ? {} : sortProps(i))}
                  className={cn(
                    "flex flex-wrap items-center gap-x-3 rounded-lg border p-2 @lg:cursor-grab",
                    sortableRow
                  )}
                >
                  <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-md checkerboard">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt=""
                      draggable={false}
                      style={{ rotate: `${item.rotation}deg` }}
                      className="size-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="truncate font-medium" title={item.file.name}>
                      {item.file.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {item.width} × {item.height},{" "}
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                  <div className="ml-auto flex">
                    <IconAction
                      icon={RotateCw}
                      label={`Rotate ${item.file.name}`}
                      disabled={busy}
                      onClick={() =>
                        change((list) =>
                          list.map((x) =>
                            x.id === item.id
                              ? { ...x, rotation: (x.rotation + 90) % 360 }
                              : x
                          )
                        )
                      }
                    />
                    <IconAction
                      icon={ArrowUp}
                      label={`Move ${item.file.name} up`}
                      disabled={i === 0 || busy}
                      onClick={() => move(i, i - 1)}
                    />
                    <IconAction
                      icon={ArrowDown}
                      label={`Move ${item.file.name} down`}
                      disabled={i === items.length - 1 || busy}
                      onClick={() => move(i, i + 1)}
                    />
                    <IconAction
                      icon={Trash2}
                      label={`Remove ${item.file.name}`}
                      disabled={busy}
                      onClick={() =>
                        change((list) => list.filter((x) => x.id !== item.id))
                      }
                    />
                  </div>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel className="@3xl:sticky @3xl:top-20">
            <SelectField
              label="Page size"
              value={pageSize}
              options={(
                Object.keys(PAGE_SIZES) as (keyof typeof PAGE_SIZES)[]
              ).map((key) => ({ value: key, label: PAGE_SIZES[key].label }))}
              onChange={(next) => {
                setPageSize(next)
                setResult(null)
              }}
            />
            <div className="mt-5 space-y-3">
              {result ? (
                <>
                  <Notice tone="success">Your PDF is ready.</Notice>
                  <DownloadButton blob={result} filename="images.pdf" />
                </>
              ) : (
                <RunButton
                  icon={FileImage}
                  busy={busy}
                  busyLabel="Creating PDF…"
                  disabled={loading}
                  onClick={convert}
                >
                  Create PDF
                </RunButton>
              )}
            </div>
          </Panel>
        </div>
      )}
    </div>
  )
}
