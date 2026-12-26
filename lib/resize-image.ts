import type { ImageResult } from "@/hooks/use-image-batch"
import { baseName } from "@/lib/files"
import {
  canvasToBlob,
  createCanvas,
  drawContained,
  freeCanvas,
  imageSize,
} from "@/lib/image"

export const PRESETS = {
  square: { label: "Instagram post, square (1080 × 1080)", size: [1080, 1080] },
  portrait: {
    label: "Instagram post, portrait (1080 × 1350)",
    size: [1080, 1350],
  },
  story: { label: "Story or Reel (1080 × 1920)", size: [1080, 1920] },
  profile: { label: "Profile photo (400 × 400)", size: [400, 400] },
  thumbnail: { label: "YouTube thumbnail (1280 × 720)", size: [1280, 720] },
  xheader: { label: "X header (1500 × 500)", size: [1500, 500] },
  linkedin: { label: "LinkedIn banner (1584 × 396)", size: [1584, 396] },
  fullhd: { label: "Full HD (1920 × 1080)", size: [1920, 1080] },
} as const

export type SizeMode = "custom" | "percent" | "original" | keyof typeof PRESETS

/** Shares of the original picture, 0 to 100. */
export interface CropArea {
  x: number
  y: number
  width: number
  height: number
}

export interface ResizeSettings {
  mode: SizeMode
  width: number // 0 means "work it out from the height"
  height: number
  percent: number
  fit: "crop" | "inside" | "pad"
  format: "same" | "jpeg" | "png" | "webp"
  crop: CropArea | null
}

/** The exact box asked for, when both sides are known. */
export function targetBox(s: ResizeSettings): [number, number] | null {
  if (s.mode === "original" || s.mode === "percent") return null
  if (s.mode !== "custom") return [...PRESETS[s.mode].size]
  return s.width && s.height ? [s.width, s.height] : null
}

/** Shape the crop must keep, if any. */
export function cropRatio(s: ResizeSettings) {
  const box = targetBox(s)
  return box && s.fit === "crop" ? box[0] / box[1] : undefined
}

/** Largest centered area with the given shape. */
export function centeredCrop(
  width: number,
  height: number,
  ratio: number
): CropArea {
  const w = Math.min(1, (height * ratio) / width) * 100
  const h = Math.min(1, width / ratio / height) * 100
  return { x: (100 - w) / 2, y: (100 - h) / 2, width: w, height: h }
}

const side = (n: number) => Math.max(1, Math.round(n))

/** Which part of the picture is used and how large the result is. */
export function planResize(width: number, height: number, s: ResizeSettings) {
  const box = targetBox(s)
  const ratio = cropRatio(s)
  const area =
    s.crop ??
    (ratio
      ? centeredCrop(width, height, ratio)
      : { x: 0, y: 0, width: 100, height: 100 })
  const region = {
    x: (area.x / 100) * width,
    y: (area.y / 100) * height,
    width: Math.max(1, (area.width / 100) * width),
    height: Math.max(1, (area.height / 100) * height),
  }

  let output: [number, number]
  if (box && s.fit !== "inside") output = box
  else {
    let scale = 1
    if (box) {
      scale = Math.min(box[0] / region.width, box[1] / region.height)
    } else if (s.mode === "percent") scale = s.percent / 100
    else if (s.mode === "custom" && s.width) scale = s.width / region.width
    else if (s.mode === "custom" && s.height) scale = s.height / region.height
    output = [side(region.width * scale), side(region.height * scale)]
  }
  return { region, width: output[0], height: output[1] }
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
}

export async function resizeImage(
  img: HTMLImageElement,
  file: File,
  settings: ResizeSettings
): Promise<ImageResult> {
  const size = imageSize(img)
  const { region, width, height } = planResize(
    size.width,
    size.height,
    settings
  )
  if (width > 16384 || height > 16384 || width * height > 120_000_000) {
    throw new Error(
      "This size is too large for a browser. Choose a smaller one."
    )
  }
  const type =
    settings.format !== "same"
      ? `image/${settings.format}`
      : file.type in EXTENSIONS
        ? file.type
        : "image/png"

  const { canvas, ctx } = createCanvas(width, height)
  const pad = settings.fit === "pad" && targetBox(settings) !== null
  if (pad || type === "image/jpeg") {
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, width, height)
  }
  if (pad) {
    // Cut first, then center the piece on the white area.
    const piece = createCanvas(side(region.width), side(region.height))
    piece.ctx.drawImage(
      img,
      region.x,
      region.y,
      region.width,
      region.height,
      0,
      0,
      piece.canvas.width,
      piece.canvas.height
    )
    drawContained(
      ctx,
      piece.canvas,
      piece.canvas.width,
      piece.canvas.height,
      width,
      height
    )
    freeCanvas(piece.canvas)
  } else {
    ctx.drawImage(
      img,
      region.x,
      region.y,
      region.width,
      region.height,
      0,
      0,
      width,
      height
    )
  }
  const blob = await canvasToBlob(canvas, type, 0.92)
  freeCanvas(canvas)
  if (blob.type !== type && settings.format === "webp") {
    throw new Error("This browser cannot save WebP. Choose JPG or PNG.")
  }
  return {
    blob,
    name: `${baseName(file.name)}-${width}x${height}.${EXTENSIONS[blob.type]}`,
  }
}
