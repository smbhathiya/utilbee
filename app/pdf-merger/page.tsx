"use client"

import { useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  FileImage,
  FileStack,
  FileText,
  Loader2,
  Trash2,
} from "lucide-react"
import { PDFDocument } from "pdf-lib"

import { Notice, Panel, StatList } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import {
  DownloadButton,
  IconAction,
  RunButton,
  sortableRow,
} from "@/components/tool/file-parts"
import { Button } from "@/components/ui/button"
import { useDragSort } from "@/hooks/use-drag-sort"
import {
  createId,
  formatBytes,
  isImageFile,
  isPdfFile,
  moveItem,
} from "@/lib/files"
import {
  addImagePage,
  embedImageFile,
  openPdf,
  pdfBlob,
  pdfErrorMessage,
} from "@/lib/pdf"
import { cn } from "@/lib/utils"

interface Item {
  id: string
  file: File
  isImage: boolean
  pages: number | null // null while the file is being read
  error?: string
}

export default function PDFMerger() {
  const [items, setItems] = useState<Item[]>([])
  const [merging, setMerging] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)

  /** Any change to the list makes the last merged file out of date. */
  const change = (next: (items: Item[]) => Item[]) => {
    setItems(next)
    setResult(null)
    setError(null)
  }
  const move = (from: number, to: number) =>
    change((list) => moveItem(list, from, to))
  const sortProps = useDragSort(move)

  const addFiles = async (files: File[]) => {
    const accepted = files.filter((f) => isPdfFile(f) || isImageFile(f))
    const added = accepted.map<Item>((file) => ({
      id: createId(),
      file,
      isImage: !isPdfFile(file),
      pages: isPdfFile(file) ? null : 1,
    }))
    change((list) => [...list, ...added])
    if (accepted.length < files.length) {
      setError("Some files were skipped. Only PDFs and images can be merged.")
    }

    for (const item of added) {
      if (item.isImage) continue
      let update: Partial<Item>
      try {
        const pdf = await openPdf(await item.file.arrayBuffer())
        update = { pages: pdf.getPageCount() }
      } catch (err) {
        update = { pages: 0, error: pdfErrorMessage(err, item.file.name) }
      }
      setItems((list) =>
        list.map((i) => (i.id === item.id ? { ...i, ...update } : i))
      )
    }
  }

  const merge = async () => {
    setMerging(true)
    setError(null)
    let current = ""
    try {
      const merged = await PDFDocument.create()
      for (const item of items) {
        current = item.file.name
        if (item.isImage) {
          addImagePage(merged, await embedImageFile(merged, item.file), 0)
        } else {
          const source = await openPdf(await item.file.arrayBuffer())
          const pages = await merged.copyPages(source, source.getPageIndices())
          pages.forEach((page) => merged.addPage(page))
        }
      }
      setResult(pdfBlob(await merged.save()))
    } catch (err) {
      console.error(err)
      setError(pdfErrorMessage(err, current))
    } finally {
      setMerging(false)
    }
  }

  const reading = items.some((i) => i.pages === null)
  const broken = items.some((i) => i.error)
  const totalPages = items.reduce((sum, i) => sum + (i.pages ?? 0), 0)

  return (
    <div className="space-y-6">
      <Dropzone
        multiple
        compact={items.length > 0}
        accept="application/pdf,.pdf,image/*"
        title={items.length ? "Add more files" : "Choose PDFs or images"}
        hint="Drop files here or browse. JPG, PNG, WebP, GIF, BMP and SVG work too."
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
            title="Files, in order"
            action={
              <Button
                variant="ghost"
                size="sm"
                disabled={merging}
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
                  {...(merging ? {} : sortProps(i))}
                  className={cn(
                    "flex flex-wrap items-center gap-x-3 rounded-lg border p-2 pl-3 @lg:cursor-grab",
                    sortableRow,
                    item.error && "border-destructive/50"
                  )}
                >
                  {item.isImage ? (
                    <FileImage className="size-5 shrink-0 text-muted-foreground" />
                  ) : (
                    <FileText className="size-5 shrink-0 text-muted-foreground" />
                  )}
                  <div className="min-w-0 flex-1 basis-40 py-1">
                    <p className="truncate font-medium" title={item.file.name}>
                      {item.file.name}
                    </p>
                    <p
                      className={cn(
                        "flex items-center gap-1.5 text-sm text-muted-foreground",
                        item.error && "text-destructive"
                      )}
                    >
                      {item.error ??
                        (item.pages === null ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" />
                            Reading
                          </>
                        ) : (
                          `${item.pages} ${item.pages === 1 ? "page" : "pages"}, ${formatBytes(item.file.size)}`
                        ))}
                    </p>
                  </div>
                  <div className="ml-auto flex">
                    <IconAction
                      icon={ArrowUp}
                      label={`Move ${item.file.name} up`}
                      disabled={i === 0 || merging}
                      onClick={() => move(i, i - 1)}
                    />
                    <IconAction
                      icon={ArrowDown}
                      label={`Move ${item.file.name} down`}
                      disabled={i === items.length - 1 || merging}
                      onClick={() => move(i, i + 1)}
                    />
                    <IconAction
                      icon={Trash2}
                      label={`Remove ${item.file.name}`}
                      disabled={merging}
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
            <StatList
              items={[
                { label: "Files", value: items.length },
                { label: "Pages", value: totalPages },
              ]}
            />
            <div className="mt-5 space-y-3">
              {result ? (
                <>
                  <Notice tone="success">Your merged PDF is ready.</Notice>
                  <DownloadButton blob={result} filename="merged.pdf" />
                </>
              ) : (
                <>
                  <RunButton
                    icon={FileStack}
                    busy={merging}
                    busyLabel="Merging…"
                    disabled={items.length < 2 || reading || broken}
                    onClick={merge}
                  >
                    Merge files
                  </RunButton>
                  {(broken || items.length < 2) && (
                    <p className="text-sm text-muted-foreground">
                      {broken
                        ? "Remove the files marked in red to continue."
                        : "Add at least one more file."}
                    </p>
                  )}
                </>
              )}
            </div>
          </Panel>
        </div>
      )}
    </div>
  )
}
