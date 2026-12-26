import { useEffect, useRef, useState } from "react"

import { createId, isImageFile } from "@/lib/files"
import { imageSize, loadImage } from "@/lib/image"

export interface ImageResult {
  blob: Blob
  name: string
}

export interface BatchItem<S> {
  id: string
  file: File
  url: string
  width: number
  height: number
  settings: S
  busy: boolean
  result?: ImageResult
  error?: string
}

/**
 * Runs `process` for each image, one at a time to keep memory use low.
 * When settings change mid-run, only the newest result is kept.
 */
export function useImageBatch<S>(
  process: (
    img: HTMLImageElement,
    file: File,
    settings: S
  ) => Promise<ImageResult>
) {
  const [items, setItems] = useState<BatchItem<S>[]>([])
  const [skipped, setSkipped] = useState<string[]>([])
  const queue = useRef(Promise.resolve())
  const latest = useRef(new Map<string, number>())
  const urls = useRef(new Set<string>())

  useEffect(() => {
    const jobs = latest.current
    const created = urls.current
    return () => {
      jobs.clear()
      created.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  const patch = (id: string, update: Partial<BatchItem<S>>) =>
    setItems((list) =>
      list.map((item) => (item.id === id ? { ...item, ...update } : item))
    )

  const run = (item: BatchItem<S>, settings: S) => {
    const token = (latest.current.get(item.id) ?? 0) + 1
    latest.current.set(item.id, token)
    const isStale = () => latest.current.get(item.id) !== token
    patch(item.id, { settings, busy: true, error: undefined })

    queue.current = queue.current.then(async () => {
      if (isStale()) return
      try {
        const img = await loadImage(item.url)
        const result = await process(img, item.file, settings)
        if (!isStale()) {
          patch(item.id, { ...imageSize(img), result, busy: false })
        }
      } catch (err) {
        if (isStale()) return
        const error =
          err instanceof Error ? err.message : "This image could not be read."
        patch(item.id, { result: undefined, error, busy: false })
      }
    })
  }

  const release = (item: BatchItem<S>) => {
    latest.current.delete(item.id)
    urls.current.delete(item.url)
    URL.revokeObjectURL(item.url)
  }

  return {
    items,
    skipped,
    clearSkipped: () => setSkipped([]),
    add(files: File[], settings: S) {
      const accepted = files.filter(isImageFile)
      setSkipped(files.filter((f) => !isImageFile(f)).map((f) => f.name))
      const added = accepted.map<BatchItem<S>>((file) => {
        const url = URL.createObjectURL(file)
        urls.current.add(url)
        return {
          id: createId(),
          file,
          url,
          width: 0,
          height: 0,
          settings,
          busy: true,
        }
      })
      setItems((list) => [...list, ...added])
      added.forEach((item) => run(item, settings))
    },
    update: run,
    updateAll(settings: S) {
      items.forEach((item) => run(item, settings))
    },
    remove(item: BatchItem<S>) {
      release(item)
      setItems((list) => list.filter((i) => i.id !== item.id))
    },
    clear() {
      items.forEach(release)
      setItems([])
    },
  }
}
