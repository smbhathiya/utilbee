import { canvasToBlob, createCanvas, freeCanvas, imageSize } from "@/lib/image"

export type BackgroundReply =
  | { type: "progress"; value: number }
  | { type: "working" }
  | { type: "done"; mask: Uint8ClampedArray<ArrayBuffer> }
  | { type: "error"; message: string }

const SIZE = 1024
const LARGEST = 4096 // longest side of the result

/** Finds the subject of photos. The model stays loaded until `close`. */
export class BackgroundRemover {
  private worker: Worker | null = null

  /** Returns the photo with a transparent background, as a PNG. */
  async cut(
    img: HTMLImageElement,
    onStatus: (download: number | null) => void
  ): Promise<Blob> {
    const small = createCanvas(SIZE, SIZE)
    small.ctx.fillStyle = "#ffffff"
    small.ctx.fillRect(0, 0, SIZE, SIZE)
    small.ctx.drawImage(img, 0, 0, SIZE, SIZE)
    const pixels = small.ctx.getImageData(0, 0, SIZE, SIZE).data

    this.worker ??= new Worker(
      new URL("./background.worker.ts", import.meta.url),
      { type: "module" }
    )
    const worker = this.worker
    const mask = await new Promise<Uint8ClampedArray<ArrayBuffer>>(
      (resolve, reject) => {
        worker.onmessage = ({ data }: MessageEvent<BackgroundReply>) => {
          if (data.type === "progress") onStatus(data.value)
          else if (data.type === "working") onStatus(null)
          else if (data.type === "done") resolve(data.mask)
          else reject(new Error(data.message))
        }
        worker.onerror = () => {
          this.close()
          reject(
            new Error(
              "The background tool stopped. Check your connection and try again."
            )
          )
        }
        worker.postMessage(pixels, [pixels.buffer])
      }
    )

    small.ctx.putImageData(new ImageData(mask, SIZE, SIZE), 0, 0)
    const size = imageSize(img)
    const scale = Math.min(1, LARGEST / Math.max(size.width, size.height))
    const width = Math.max(1, Math.round(size.width * scale))
    const height = Math.max(1, Math.round(size.height * scale))
    const { canvas, ctx } = createCanvas(width, height)
    ctx.drawImage(img, 0, 0, width, height)
    ctx.globalCompositeOperation = "destination-in"
    ctx.drawImage(small.canvas, 0, 0, width, height)
    const blob = await canvasToBlob(canvas, "image/png")
    freeCanvas(small.canvas)
    freeCanvas(canvas)
    return blob
  }

  close() {
    this.worker?.terminate()
    this.worker = null
  }
}

/** Puts a cut-out on a plain color. */
export async function paintBehind(cutout: ImageBitmap, color: string) {
  const { canvas, ctx } = createCanvas(cutout.width, cutout.height)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(cutout, 0, 0)
  const blob = await canvasToBlob(canvas, "image/png")
  freeCanvas(canvas)
  return blob
}
