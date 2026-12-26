import {
  degrees,
  PDFDocument,
  PDFName,
  PDFRef,
  PDFString,
  rgb,
  StandardFonts,
  type PDFImage,
  type PDFPage,
} from "pdf-lib"

import type {
  ImageSource,
  PdfJob,
  PdfJobResults,
  PdfPart,
  PdfReply,
  Watermark,
} from "@/lib/pdf"

// pdf-lib only runs here, off the page, so large files never freeze the
// interface. The page ends the worker after each job, which frees its memory.

let currentFile = "" // named in error messages

const SAVE = { useObjectStreams: true, objectsPerTick: Infinity }

/** Rejects encrypted files, whose pages would be copied as blank. */
async function open(file: File) {
  currentFile = file.name
  return PDFDocument.load(await file.arrayBuffer(), {
    updateMetadata: false,
    parseSpeed: Infinity,
  })
}

async function toBlob(pdf: PDFDocument) {
  const bytes = await pdf.save(SAVE)
  return new Blob([bytes as unknown as BlobPart], { type: "application/pdf" })
}

async function embedImage(pdf: PDFDocument, source: ImageSource) {
  currentFile = source.name
  const bytes = await source.data.arrayBuffer()
  return source.type === "jpeg" ? pdf.embedJpg(bytes) : pdf.embedPng(bytes)
}

/** Adds a page with the image centred and turned clockwise by `rotation`. */
async function addImagePage(
  pdf: PDFDocument,
  source: ImageSource,
  rotation: number,
  pageSize?: [number, number]
) {
  const image = await embedImage(pdf, source)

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
  pdf.addPage([pageWidth, pageHeight]).drawImage(image, {
    x: pageWidth / 2 - (cos * width) / 2 + (sin * height) / 2,
    y: pageHeight / 2 - (sin * width) / 2 - (cos * height) / 2,
    width,
    height,
    rotate: degrees(-rotation),
  })
  await image.embed() // lets the source pixels go before the next image
}

async function build(parts: PdfPart[]) {
  const output = await PDFDocument.create()

  // Copy all pages of one file together, so fonts and images they share are
  // stored once. Each file is opened just before its first page is needed.
  const wanted = new Map<File, number[]>()
  for (const part of parts) {
    if (part.kind !== "page") continue
    const list = wanted.get(part.file)
    if (list) list.push(part.index)
    else wanted.set(part.file, [part.index])
  }
  const copies = new Map<File, Awaited<ReturnType<PDFDocument["copyPages"]>>>()

  for (const part of parts) {
    if (part.kind === "image") {
      await addImagePage(output, part.image, part.rotation, part.pageSize)
    } else if (part.kind === "file") {
      const source = await open(part.file)
      const pages = await output.copyPages(source, source.getPageIndices())
      pages.forEach((page) => output.addPage(page))
    } else {
      let pages = copies.get(part.file)
      if (!pages) {
        const source = await open(part.file)
        pages = await output.copyPages(source, wanted.get(part.file)!)
        copies.set(part.file, pages)
      }
      const page = pages.shift()!
      if (part.rotation) {
        page.setRotation(
          degrees((page.getRotation().angle + part.rotation) % 360)
        )
      }
      output.addPage(page)
    }
  }
  return toBlob(output)
}

async function split(file: File) {
  const source = await open(file)
  const outputs: Blob[] = []
  for (const index of source.getPageIndices()) {
    const pdf = await PDFDocument.create()
    const [page] = await pdf.copyPages(source, [index])
    pdf.addPage(page)
    outputs.push(await toBlob(pdf))
  }
  return outputs
}

async function compress(file: File, removeDetails: boolean) {
  const pdf = await open(file)
  if (removeDetails) {
    // Details live in two places: the info dictionary and an XMP block.
    const { context, catalog } = pdf
    const xmp = catalog.get(PDFName.of("Metadata"))
    if (xmp instanceof PDFRef) context.delete(xmp)
    catalog.delete(PDFName.of("Metadata"))
    const info = context.trailerInfo.Info
    if (info instanceof PDFRef) context.delete(info)
    context.trailerInfo.Info = undefined
  }
  return toBlob(pdf)
}

/** These characters would end or break a text string inside a PDF. */
const escapeForPdf = (url: string) =>
  url.replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\\/g, "%5C")

async function addLinks(job: Extract<PdfJob, { type: "links" }>) {
  const pdf = await open(job.file)
  for (const link of job.links) {
    const annotation = pdf.context.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: link.rect,
      Border: [0, 0, 0],
      A: {
        Type: "Action",
        S: "URI",
        URI: PDFString.of(escapeForPdf(link.url)),
      },
    })
    pdf.getPage(link.pageIndex).node.addAnnot(pdf.context.register(annotation))
  }
  return toBlob(pdf)
}

/**
 * A page as the reader sees it, after rotation and cropping. `place` turns a
 * point measured from the visible bottom left corner into page coordinates.
 */
function visiblePage(page: PDFPage) {
  const { x, y, width: w, height: h } = page.getCropBox()
  const angle = ((page.getRotation().angle % 360) + 360) % 360
  const sideways = angle % 180 !== 0
  return {
    angle,
    width: sideways ? h : w,
    height: sideways ? w : h,
    place(vx: number, vy: number) {
      if (angle === 90) return { x: x + w - vy, y: y + vx }
      if (angle === 180) return { x: x + w - vx, y: y + h - vy }
      if (angle === 270) return { x: x + vy, y: y + h - vx }
      return { x: x + vx, y: y + vy }
    },
  }
}

function drawWatermark(page: PDFPage, image: PDFImage, mark: Watermark) {
  const view = visiblePage(page)
  const tilt = mark.diagonal ? Math.atan2(view.height, view.width) : 0
  const room = mark.diagonal ? Math.hypot(view.width, view.height) : view.width
  let width = room * mark.span
  let height = (width * image.height) / image.width
  // Short words would otherwise become taller than the page.
  const tallest = Math.min(view.width, view.height) * 0.4
  if (height > tallest) {
    width *= tallest / height
    height = tallest
  }
  const cos = Math.cos(tilt)
  const sin = Math.sin(tilt)
  page.drawImage(image, {
    ...view.place(
      view.width / 2 - (cos * width - sin * height) / 2,
      view.height / 2 - (sin * width + cos * height) / 2
    ),
    width,
    height,
    opacity: mark.opacity,
    rotate: degrees(view.angle + (tilt * 180) / Math.PI),
  })
}

async function stamp(job: Extract<PdfJob, { type: "stamp" }>) {
  const { numbers, watermark, only } = job
  const pdf = await open(job.file)
  const image = watermark && (await embedImage(pdf, watermark.image))
  const font = numbers && (await pdf.embedFont(StandardFonts.Helvetica))
  const pages = pdf.getPages()
  const skipped = numbers?.skipFirst ? 1 : 0
  const last = (numbers?.start ?? 1) + pages.length - skipped - 1

  pages.forEach((page, i) => {
    if (only !== undefined && i !== only - 1) return
    if (watermark && image) drawWatermark(page, image, watermark)
    if (!numbers || !font || i < skipped) return

    const n = numbers.start + i - skipped
    const text = {
      n: `${n}`,
      "page-n": `Page ${n}`,
      "n-of-total": `${n} / ${last}`,
      "page-n-of-total": `Page ${n} of ${last}`,
    }[numbers.style]
    const { size } = numbers
    const view = visiblePage(page)
    const width = font.widthOfTextAtSize(text, size)
    const margin = Math.min(36, view.width * 0.06)
    const [side, align] = numbers.position.split("-")
    const x =
      align === "left"
        ? margin
        : align === "right"
          ? view.width - margin - width
          : (view.width - width) / 2
    page.drawText(text, {
      ...view.place(
        x,
        side === "top" ? view.height - margin - size * 0.72 : margin
      ),
      size,
      font,
      color: rgb(0.2, 0.2, 0.2),
      rotate: degrees(view.angle),
    })
  })

  if (only === undefined) return toBlob(pdf)
  const preview = await PDFDocument.create()
  await pdf.flush()
  const [page] = await preview.copyPages(pdf, [only - 1])
  preview.addPage(page)
  return toBlob(preview)
}

async function placeImages(job: Extract<PdfJob, { type: "place" }>) {
  const pdf = await open(job.file)
  const images: PDFImage[] = []
  for (const source of job.images) images.push(await embedImage(pdf, source))
  for (const item of job.items) {
    const page = pdf.getPage(item.pageIndex)
    const view = visiblePage(page)
    page.drawImage(images[item.image], {
      ...view.place(
        item.x * view.width,
        (1 - item.y - item.height) * view.height
      ),
      width: item.width * view.width,
      height: item.height * view.height,
      rotate: degrees(view.angle),
    })
  }
  return toBlob(pdf)
}

async function run(job: PdfJob): Promise<PdfJobResults[PdfJob["type"]]> {
  switch (job.type) {
    case "count":
      return (await open(job.file)).getPageCount()
    case "build":
      return build(job.parts)
    case "split":
      return split(job.file)
    case "compress":
      return compress(job.file, job.removeDetails)
    case "links":
      return addLinks(job)
    case "stamp":
      return stamp(job)
    case "place":
      return placeImages(job)
    case "protect":
      throw new Error("Handled by pdf-protect.worker.ts")
  }
}

self.onmessage = async (e: MessageEvent<PdfJob>) => {
  let reply: PdfReply
  try {
    reply = { ok: true, result: await run(e.data) }
  } catch (err) {
    console.warn(err)
    const message = err instanceof Error ? err.message : ""
    reply = {
      ok: false,
      message: /encrypt|password/i.test(message)
        ? `"${currentFile}" is password-protected. Remove the protection, then add it again.`
        : `"${currentFile}" could not be read. The file may be damaged.`,
    }
  }
  self.postMessage(reply)
}
