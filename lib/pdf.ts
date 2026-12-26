import { PDFDocument, degrees, type PDFImage } from "pdf-lib"

import { canvasToBlob, createCanvas, imageSize, loadImage } from "@/lib/image"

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

/** Opens a PDF for on-screen rendering. */
export async function openForPreview(bytes: Uint8Array) {
  const pdfjs = await loadPdfJs()
  // isEvalSupported: false stops crafted fonts from running code
  // (CVE-2024-4367 affects this pdf.js version).
  return pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false })
    .promise
}

export async function renderThumbnail(
  doc: PdfjsDocument,
  pageNumber: number,
  targetWidth = 220
) {
  const page = await doc.getPage(pageNumber)
  const base = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({ scale: targetWidth / base.width })
  const { canvas, ctx } = createCanvas(
    Math.ceil(viewport.width),
    Math.ceil(viewport.height)
  )
  await page.render({ canvasContext: ctx, viewport }).promise
  return canvas.toDataURL("image/jpeg", 0.75)
}

/** Renders thumbnails one by one until done or cancelled. Previews are a
 *  bonus, so a failure here never blocks the tool. */
export async function renderThumbnails(
  bytes: Uint8Array,
  isCancelled: () => boolean,
  onThumbnail: (pageNumber: number, dataUrl: string) => void
) {
  let doc: PdfjsDocument | null = null
  try {
    doc = await openForPreview(bytes)
    for (let page = 1; page <= doc.numPages && !isCancelled(); page++) {
      const dataUrl = await renderThumbnail(doc, page)
      if (!isCancelled()) onThumbnail(page, dataUrl)
    }
  } catch (err) {
    console.warn("Page previews are unavailable:", err)
  } finally {
    await doc?.destroy()
  }
}

/** Opens a PDF for editing. Rejects encrypted files, whose pages would
 *  otherwise be copied as blank or unreadable content. */
export function openPdf(bytes: ArrayBuffer | Uint8Array) {
  return PDFDocument.load(bytes)
}

export function pdfErrorMessage(err: unknown, fileName: string) {
  const message = err instanceof Error ? err.message : ""
  if (/encrypt|password/i.test(message)) {
    return `"${fileName}" is password-protected. Remove the protection, then add it again.`
  }
  return `"${fileName}" could not be read. The file may be damaged.`
}

export function pdfBlob(bytes: Uint8Array) {
  return new Blob([bytes as unknown as BlobPart], { type: "application/pdf" })
}

/** EXIF orientation of a JPEG, 1 when upright or unknown. */
export function jpegOrientation(buffer: ArrayBuffer): number {
  const view = new DataView(buffer)
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1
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

async function rasterize(file: File, type: "image/png" | "image/jpeg") {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const { width, height } = imageSize(img)
    const { canvas, ctx } = createCanvas(width, height)
    ctx.drawImage(img, 0, 0, width, height)
    return await (await canvasToBlob(canvas, type, 0.92)).arrayBuffer()
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Embeds any browser-readable image, detected by content, not file name. */
export async function embedImageFile(
  pdf: PDFDocument,
  file: File
): Promise<PDFImage> {
  const buffer = await file.arrayBuffer()
  const head = new Uint8Array(buffer.slice(0, 4))
  const isJpeg = head[0] === 0xff && head[1] === 0xd8
  const isPng = head[0] === 0x89 && head[1] === 0x50

  if (isJpeg) {
    // PDF viewers ignore EXIF, so sideways phone photos are redrawn upright.
    return pdf.embedJpg(
      jpegOrientation(buffer) > 1 ? await rasterize(file, "image/jpeg") : buffer
    )
  }
  return pdf.embedPng(isPng ? buffer : await rasterize(file, "image/png"))
}

/** Adds a page with the image centred and turned clockwise by `rotation`. */
export function addImagePage(
  pdf: PDFDocument,
  image: PDFImage,
  rotation: number,
  pageSize?: [number, number]
) {
  const sideways = rotation % 180 !== 0
  const turnedWidth = sideways ? image.height : image.width
  const turnedHeight = sideways ? image.width : image.height
  const [pageWidth, pageHeight] = pageSize ?? [turnedWidth, turnedHeight]
  const scale = Math.min(pageWidth / turnedWidth, pageHeight / turnedHeight)
  const width = image.width * scale
  const height = image.height * scale

  // pdf-lib turns counter-clockwise around the image's bottom-left corner,
  // so work out where that corner lands when the image spins on its centre.
  const angle = (-rotation * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const page = pdf.addPage([pageWidth, pageHeight])
  page.drawImage(image, {
    x: pageWidth / 2 - (cos * width) / 2 + (sin * height) / 2,
    y: pageHeight / 2 - (sin * width) / 2 - (cos * height) / 2,
    width,
    height,
    rotate: degrees(-rotation),
  })
}
