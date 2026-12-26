import { degrees, PDFDocument, PDFName, PDFRef, PDFString } from "pdf-lib"

import type {
  ImageSource,
  PdfJob,
  PdfJobResults,
  PdfPart,
  PdfReply,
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

/** Adds a page with the image centred and turned clockwise by `rotation`. */
async function addImagePage(
  pdf: PDFDocument,
  source: ImageSource,
  rotation: number,
  pageSize?: [number, number]
) {
  currentFile = source.name
  const bytes = await source.data.arrayBuffer()
  const image =
    source.type === "jpeg"
      ? await pdf.embedJpg(bytes)
      : await pdf.embedPng(bytes)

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
