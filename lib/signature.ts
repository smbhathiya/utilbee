import { canvasToBlob, createCanvas, freeCanvas, imageSize } from "@/lib/image"

/** Something that can be placed on a page: a transparent PNG and its size. */
export interface Stamp {
  blob: Blob
  width: number
  height: number
}

/** Cuts away the empty space around the ink. Null when there is no ink. */
export async function trimToInk(
  canvas: HTMLCanvasElement
): Promise<Stamp | null> {
  const ctx = canvas.getContext("2d")
  if (!ctx || !canvas.width || !canvas.height) return null
  const { width, height } = canvas
  const { data } = ctx.getImageData(0, 0, width, height)
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 12) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  }
  if (right < 0) return null
  const w = right - left + 1
  const h = bottom - top + 1
  const output = createCanvas(w, h)
  output.ctx.drawImage(canvas, left, top, w, h, 0, 0, w, h)
  const blob = await canvasToBlob(output.canvas, "image/png")
  freeCanvas(output.canvas)
  return { blob, width: w, height: h }
}

/** Draws one line of text as a picture, so any language and font works. */
export async function textToStamp(
  text: string,
  font: string,
  color: string
): Promise<Stamp | null> {
  const size = 160
  const css = `${font.replace("SIZE", `${size}px`)}`
  const measure = createCanvas(1, 1)
  measure.ctx.font = css
  const width = Math.min(8000, measure.ctx.measureText(text).width + size * 2)
  freeCanvas(measure.canvas)

  const { canvas, ctx } = createCanvas(Math.ceil(width), size * 3)
  ctx.font = css
  ctx.fillStyle = color
  ctx.textBaseline = "middle"
  ctx.fillText(text, size, canvas.height / 2, canvas.width - size * 2)
  const stamp = await trimToInk(canvas)
  freeCanvas(canvas)
  return stamp
}

/** Turns a photo of a signature into ink on a transparent background. */
export async function imageToStamp(
  img: HTMLImageElement,
  removeWhite: boolean
): Promise<Stamp | null> {
  const size = imageSize(img)
  const scale = Math.min(1, 1200 / Math.max(size.width, size.height))
  const width = Math.max(1, Math.round(size.width * scale))
  const height = Math.max(1, Math.round(size.height * scale))
  const { canvas, ctx } = createCanvas(width, height)
  ctx.drawImage(img, 0, 0, width, height)
  if (removeWhite) {
    const pixels = ctx.getImageData(0, 0, width, height)
    const { data } = pixels
    for (let i = 0; i < data.length; i += 4) {
      const light = Math.min(data[i], data[i + 1], data[i + 2])
      // Fade between paper and ink so the edges stay smooth.
      const ink = Math.min(1, Math.max(0, (215 - light) / 70))
      data[i + 3] = Math.round(data[i + 3] * ink)
    }
    ctx.putImageData(pixels, 0, 0)
  }
  const stamp = await trimToInk(canvas)
  freeCanvas(canvas)
  return stamp
}
