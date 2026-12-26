import {
  canvasToBlob,
  createCanvas,
  freeCanvas,
  imageSize,
  loadImageFile,
} from "@/lib/image"

/* Editing: runs in a worker that only lives as long as its job. */

export interface ImageSource {
  name: string
  type: "jpeg" | "png"
  data: Blob
}

export type PdfPart =
  | { kind: "file"; file: File }
  | { kind: "page"; file: File; index: number; rotation: number }
  | {
      kind: "image"
      image: ImageSource
      rotation: number
      pageSize?: [number, number]
    }

export type NumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-center"
  | "top-right"
  | "top-left"

export interface PageNumbers {
  style: "n" | "page-n" | "n-of-total" | "page-n-of-total"
  position: NumberPosition
  size: number
  start: number
  skipFirst: boolean
}

export interface Watermark {
  image: ImageSource
  /** Share of the page the text spans, 0 to 1. */
  span: number
  opacity: number
  diagonal: boolean
}

/** An image on a page. Position and size are shares (0 to 1) of the page
 *  as the reader sees it, measured from its top left corner. */
export interface PlacedImage {
  pageIndex: number
  image: number
  x: number
  y: number
  width: number
  height: number
}

export interface PdfPermissions {
  printing: boolean
  copying: boolean
  editing: boolean
}

export interface PdfJobResults {
  count: number
  build: Blob
  split: Blob[]
  compress: Blob
  links: Blob
  stamp: Blob
  place: Blob
  protect: Blob
}

export type PdfJob =
  | { type: "count"; file: File }
  | { type: "build"; parts: PdfPart[] }
  | { type: "split"; file: File }
  | { type: "compress"; file: File; removeDetails: boolean }
  | {
      type: "links"
      file: File
      links: { pageIndex: number; rect: number[]; url: string }[]
    }
  | {
      type: "stamp"
      file: File
      numbers?: PageNumbers
      watermark?: Watermark
      /** Only return this page, for a quick preview. */
      only?: number
    }
  | { type: "place"; file: File; images: ImageSource[]; items: PlacedImage[] }
  | {
      type: "protect"
      file: File
      password: string
      permissions: PdfPermissions
    }

export type PdfReply =
  | { ok: true; result: PdfJobResults[PdfJob["type"]] }
  | { ok: false; message: string }

/** Runs one job. Rejects with a message that is ready to show. */
export function runPdfJob<J extends PdfJob>(
  job: J
): Promise<PdfJobResults[J["type"]]> {
  return new Promise((resolve, reject) => {
    // Encryption needs its own library, so only that tool downloads it.
    const worker =
      job.type === "protect"
        ? new Worker(new URL("./pdf-protect.worker.ts", import.meta.url), {
            type: "module",
          })
        : new Worker(new URL("./pdf.worker.ts", import.meta.url), {
            type: "module",
          })
    worker.onmessage = (e: MessageEvent<PdfReply>) => {
      worker.terminate()
      if (e.data.ok) resolve(e.data.result as PdfJobResults[J["type"]])
      else reject(new Error(e.data.message))
    }
    worker.onerror = () => {
      worker.terminate()
      reject(
        new Error(
          "The PDF tool stopped. Check your connection, or try smaller files."
        )
      )
    }
    worker.postMessage(job)
  })
}

export const errorText = (err: unknown) =>
  err instanceof Error ? err.message : "Something went wrong. Try again."

/** EXIF orientation of a JPEG, 1 when upright or unknown. */
function jpegOrientation(buffer: ArrayBuffer): number {
  const view = new DataView(buffer)
  let offset = 2
  while (offset + 4 <= view.byteLength) {
    const marker = view.getUint16(offset)
    const size = view.getUint16(offset + 2)
    if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return 1
    if (
      marker === 0xffe1 &&
      offset + 18 <= view.byteLength &&
      view.getUint32(offset + 4) === 0x45786966 // "Exif"
    ) {
      const tiff = offset + 10
      const little = view.getUint16(tiff) === 0x4949
      const ifd = tiff + view.getUint32(tiff + 4, little)
      if (ifd + 2 > view.byteLength) return 1
      const count = view.getUint16(ifd, little)
      for (let i = 0; i < count; i++) {
        const entry = ifd + 2 + i * 12
        if (entry + 10 > view.byteLength) return 1
        if (view.getUint16(entry, little) === 0x0112) {
          return view.getUint16(entry + 8, little)
        }
      }
      return 1
    }
    offset += 2 + size
  }
  return 1
}

/**
 * Turns any browser-readable image into a JPEG or PNG a PDF can hold.
 * Files that already fit are passed on untouched, without loading them.
 */
export async function prepareImage(file: File): Promise<ImageSource> {
  // The header is enough to know the format and orientation.
  const head = await file.slice(0, 256 * 1024).arrayBuffer()
  const bytes = new Uint8Array(head)
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50
  // PDF viewers ignore EXIF, so sideways phone photos are redrawn upright.
  if (isPng || (isJpeg && jpegOrientation(head) <= 1)) {
    return { name: file.name, type: isPng ? "png" : "jpeg", data: file }
  }

  const type = isJpeg ? "jpeg" : "png"
  let img: HTMLImageElement
  try {
    img = await loadImageFile(file)
  } catch {
    throw new Error(
      `"${file.name}" could not be read. Remove it and try again.`
    )
  }
  const { width, height } = imageSize(img)
  const { canvas, ctx } = createCanvas(width, height)
  ctx.drawImage(img, 0, 0, width, height)
  const data = await canvasToBlob(canvas, `image/${type}`, 0.92)
  freeCanvas(canvas)
  return { name: file.name, type, data }
}

/* Viewing: pdf.js draws pages, in its own worker. */

const PDFJS_BASE = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174"

export interface PdfjsViewport {
  width: number
  height: number
  convertToPdfPoint: (x: number, y: number) => [number, number]
}

export interface PdfjsRenderTask {
  promise: Promise<void>
  cancel: () => void
}

export interface PdfjsPage {
  getViewport: (opts: { scale: number }) => PdfjsViewport
  render: (params: {
    canvasContext: CanvasRenderingContext2D
    viewport: PdfjsViewport
  }) => PdfjsRenderTask
  cleanup: () => void
}

export interface PdfjsDocument {
  numPages: number
  getPage: (num: number) => Promise<PdfjsPage>
  destroy: () => Promise<void>
}

interface PdfjsLib {
  GlobalWorkerOptions: { workerSrc: string }
  getDocument: (opts: { data: Uint8Array; isEvalSupported: boolean }) => {
    promise: Promise<PdfjsDocument>
  }
}

let pdfjsPromise: Promise<PdfjsLib> | null = null

function loadPdfJs(): Promise<PdfjsLib> {
  pdfjsPromise ??= new Promise<PdfjsLib>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = `${PDFJS_BASE}/pdf.min.js`
    script.onload = () => {
      const lib = (window as unknown as { pdfjsLib: PdfjsLib }).pdfjsLib
      lib.GlobalWorkerOptions.workerSrc = `${PDFJS_BASE}/pdf.worker.min.js`
      resolve(lib)
    }
    script.onerror = () => {
      pdfjsPromise = null // allow a retry once the connection is back
      script.remove()
      reject(new Error("The page viewer could not be loaded."))
    }
    document.head.appendChild(script)
  })
  return pdfjsPromise
}

/** An open PDF that draws pages on request, one at a time. */
export class PdfPreview {
  private doc: Promise<PdfjsDocument> | null = null
  private queue: Promise<unknown> = Promise.resolve()
  private thumbnails = new Map<number, Blob>()
  private closed = false

  constructor(private file: Blob) {}

  /** The document is only opened when something needs to be drawn. */
  open(): Promise<PdfjsDocument> {
    this.doc ??= (async () => {
      const pdfjs = await loadPdfJs()
      const data = new Uint8Array(await this.file.arrayBuffer())
      // isEvalSupported: false stops crafted fonts from running code
      // (CVE-2024-4367 affects this pdf.js version).
      return pdfjs.getDocument({ data, isEvalSupported: false }).promise
    })()
    return this.doc
  }

  /** Draws one page after any that are already waiting. */
  private enqueue<T>(run: () => Promise<T>): Promise<T> {
    const result = this.queue.then(run)
    this.queue = result.catch(() => {})
    return result
  }

  private async draw(
    pageNumber: number,
    scaleFor: (width: number, height: number) => number,
    type: string,
    quality: number
  ): Promise<Blob> {
    const page = await (await this.open()).getPage(pageNumber)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({
      scale: scaleFor(base.width, base.height),
    })
    const { canvas, ctx } = createCanvas(
      Math.ceil(viewport.width),
      Math.ceil(viewport.height)
    )
    try {
      await page.render({ canvasContext: ctx, viewport }).promise
      return await canvasToBlob(canvas, type, quality)
    } finally {
      freeCanvas(canvas)
      page.cleanup()
    }
  }

  /** Resolves to null when closed or no longer wanted. */
  thumbnail(pageNumber: number, isWanted: () => boolean): Promise<Blob | null> {
    return this.enqueue(async () => {
      const cached = this.thumbnails.get(pageNumber)
      if (cached) return cached
      if (this.closed || !isWanted()) return null
      const blob = await this.draw(
        pageNumber,
        (width) => 220 / width,
        "image/jpeg",
        0.75
      )
      this.thumbnails.set(pageNumber, blob)
      return blob
    })
  }

  /** A full picture of a page. PDF units are 72 to the inch. */
  picture(
    pageNumber: number,
    dpi: number,
    type: "image/jpeg" | "image/png" = "image/png"
  ): Promise<Blob> {
    return this.enqueue(() =>
      this.draw(
        pageNumber,
        // Phones cannot hold canvases much above 16 megapixels.
        (width, height) =>
          Math.min(dpi / 72, Math.sqrt(16_000_000 / (width * height))),
        type,
        0.92
      )
    )
  }

  close() {
    this.closed = true
    this.thumbnails.clear()
    void this.doc?.then((doc) => doc.destroy()).catch(() => {})
    this.doc = null
  }
}
