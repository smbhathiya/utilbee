export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("This image could not be read."))
    img.src = src
  })
}

/** Loads an image file without keeping its temporary address around. */
export async function loadImageFile(file: Blob) {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    await img.decode().catch(() => {}) // drawable before the address is freed
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Natural size, with a fallback for SVGs that declare no dimensions. */
export function imageSize(img: HTMLImageElement) {
  return { width: img.naturalWidth || 512, height: img.naturalHeight || 512 }
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) throw new Error("Canvas is not available in this browser.")
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  return { canvas, ctx }
}

/** Hands canvas memory back now; Safari in particular keeps it for long. */
export function freeCanvas(canvas: HTMLCanvasElement) {
  canvas.width = 0
  canvas.height = 0
}

/** A small copy for lists, so full-size photos do not stay in memory. */
export async function createThumbnail(img: HTMLImageElement, max = 192) {
  const size = imageSize(img)
  const scale = Math.min(1, max / Math.max(size.width, size.height))
  const width = Math.max(1, Math.round(size.width * scale))
  const height = Math.max(1, Math.round(size.height * scale))
  const { canvas, ctx } = createCanvas(width, height)
  ctx.drawImage(img, 0, 0, width, height)
  const blob = await canvasToBlob(canvas, "image/png")
  freeCanvas(canvas)
  return blob
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error("This image is too large to process.")),
      type,
      quality
    )
  )
}

/** Draws an image centred inside a box without stretching it. */
export function drawContained(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  boxWidth: number,
  boxHeight: number
) {
  const scale = Math.min(boxWidth / sourceWidth, boxHeight / sourceHeight)
  const width = sourceWidth * scale
  const height = sourceHeight * scale
  ctx.drawImage(
    source,
    (boxWidth - width) / 2,
    (boxHeight - height) / 2,
    width,
    height
  )
}

/** 24-bit BMP. Browsers cannot export BMP from a canvas themselves. */
export function encodeBmp({ data, width, height }: ImageData): Blob {
  const rowBytes = Math.ceil((width * 3) / 4) * 4
  const pixelBytes = rowBytes * height
  const buffer = new ArrayBuffer(54 + pixelBytes)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)

  view.setUint16(0, 0x4d42, true) // "BM"
  view.setUint32(2, buffer.byteLength, true)
  view.setUint32(10, 54, true)
  view.setUint32(14, 40, true)
  view.setInt32(18, width, true)
  view.setInt32(22, height, true)
  view.setUint16(26, 1, true)
  view.setUint16(28, 24, true)
  view.setUint32(34, pixelBytes, true)
  view.setInt32(38, 2835, true)
  view.setInt32(42, 2835, true)

  for (let y = 0; y < height; y++) {
    let offset = 54 + (height - 1 - y) * rowBytes
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      bytes[offset++] = data[i + 2]
      bytes[offset++] = data[i + 1]
      bytes[offset++] = data[i]
    }
  }
  return new Blob([buffer], { type: "image/bmp" })
}

/** One 32-bit bitmap in the layout an ICO file expects. */
function icoBitmap({ data, width, height }: ImageData): Uint8Array {
  const maskRow = Math.ceil(width / 32) * 4
  const pixelBytes = width * height * 4
  const buffer = new ArrayBuffer(40 + pixelBytes + maskRow * height)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)

  view.setUint32(0, 40, true)
  view.setInt32(4, width, true)
  view.setInt32(8, height * 2, true) // colour rows plus mask rows
  view.setUint16(12, 1, true)
  view.setUint16(14, 32, true)
  view.setUint32(20, pixelBytes + maskRow * height, true)

  let offset = 40
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      bytes[offset++] = data[i + 2]
      bytes[offset++] = data[i + 1]
      bytes[offset++] = data[i]
      bytes[offset++] = data[i + 3]
    }
  }
  return bytes
}

/** Builds a real .ico holding one or more sizes. */
export function encodeIco(images: ImageData[]): Blob {
  const bitmaps = images.map(icoBitmap)
  const headerSize = 6 + images.length * 16
  const header = new ArrayBuffer(headerSize)
  const view = new DataView(header)
  view.setUint16(2, 1, true)
  view.setUint16(4, images.length, true)

  let offset = headerSize
  images.forEach((image, i) => {
    const entry = 6 + i * 16
    view.setUint8(entry, image.width >= 256 ? 0 : image.width)
    view.setUint8(entry + 1, image.height >= 256 ? 0 : image.height)
    view.setUint16(entry + 4, 1, true)
    view.setUint16(entry + 6, 32, true)
    view.setUint32(entry + 8, bitmaps[i].length, true)
    view.setUint32(entry + 12, offset, true)
    offset += bitmaps[i].length
  })

  return new Blob([header, ...(bitmaps as unknown as BlobPart[])], {
    type: "image/x-icon",
  })
}

/** Renders an on-page SVG to a white-backed PNG at the given pixel size. */
export async function svgToPng(
  svg: SVGSVGElement,
  width: number,
  height: number,
  padding: number
): Promise<Blob> {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  clone.setAttribute("width", String(width))
  clone.setAttribute("height", String(height))
  clone.removeAttribute("style")
  clone.removeAttribute("class")
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], {
      type: "image/svg+xml",
    })
  )
  try {
    const img = await loadImage(url)
    const { canvas, ctx } = createCanvas(
      width + padding * 2,
      height + padding * 2
    )
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, padding, padding, width, height)
    const blob = await canvasToBlob(canvas, "image/png")
    freeCanvas(canvas)
    return blob
  } finally {
    URL.revokeObjectURL(url)
  }
}
