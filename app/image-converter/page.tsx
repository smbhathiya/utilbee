"use client"

import { useState } from "react"
import { Download, Loader2, Trash2 } from "lucide-react"

import { BlobImage } from "@/components/tool/blob-image"
import {
  Notice,
  Panel,
  Segmented,
  SelectField,
  SliderField,
} from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { IconAction, RunButton } from "@/components/tool/file-parts"
import { Button } from "@/components/ui/button"
import { useImageBatch } from "@/hooks/use-image-batch"
import { baseName, downloadBlob, downloadZip, formatBytes } from "@/lib/files"
import {
  canvasToBlob,
  createCanvas,
  drawContained,
  encodeBmp,
  encodeIco,
  freeCanvas,
  imageSize,
} from "@/lib/image"

type Format = "png" | "jpeg" | "webp" | "ico" | "bmp"

interface Settings {
  format: Format
  quality: number
  icoSize: number
}

const FORMATS: Record<Format, { label: string; ext: string }> = {
  png: { label: "PNG", ext: "png" },
  jpeg: { label: "JPG", ext: "jpg" },
  webp: { label: "WebP", ext: "webp" },
  ico: { label: "ICO", ext: "ico" },
  bmp: { label: "BMP", ext: "bmp" },
}

const FORMAT_OPTIONS = (Object.keys(FORMATS) as Format[]).map((value) => ({
  value,
  label: FORMATS[value].label,
}))

const ICO_SIZES = [16, 32, 48, 64, 128, 256].map((n) => ({
  value: n,
  label: `${n} × ${n} px`,
}))

async function convert(
  img: HTMLImageElement,
  file: File,
  { format, quality, icoSize }: Settings
) {
  const size = imageSize(img)
  const width = format === "ico" ? icoSize : size.width
  const height = format === "ico" ? icoSize : size.height
  const { canvas, ctx } = createCanvas(width, height)
  if (format === "jpeg" || format === "bmp") {
    // These formats have no transparency.
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, width, height)
  }
  drawContained(ctx, img, size.width, size.height, width, height)

  let blob: Blob
  if (format === "ico") {
    blob = encodeIco([ctx.getImageData(0, 0, width, height)])
  } else if (format === "bmp") {
    blob = encodeBmp(ctx.getImageData(0, 0, width, height))
  } else {
    const type = `image/${format}`
    blob = await canvasToBlob(canvas, type, quality / 100)
    // Browsers quietly return a PNG for formats they cannot write.
    if (blob.type !== type) {
      throw new Error(
        `This browser cannot save ${FORMATS[format].label}. Choose another format.`
      )
    }
  }
  freeCanvas(canvas)
  return { blob, name: `${baseName(file.name)}.${FORMATS[format].ext}` }
}

export default function ImageConverter() {
  const [settings, setSettings] = useState<Settings>({
    format: "png",
    quality: 90,
    icoSize: 32,
  })
  const [zipping, setZipping] = useState(false)
  const [zipError, setZipError] = useState(false)
  const batch = useImageBatch(convert)
  const { items, skipped } = batch

  const change = (update: Partial<Settings>) => {
    const next = { ...settings, ...update }
    setSettings(next)
    batch.updateAll(next)
  }

  const done = items.flatMap((item) =>
    item.result && !item.busy ? [item.result] : []
  )
  const busy = items.some((item) => item.busy)
  const hasQuality = settings.format === "jpeg" || settings.format === "webp"

  const saveAll = async () => {
    setZipError(false)
    setZipping(true)
    try {
      await downloadZip(done, "converted-images.zip")
    } catch {
      setZipError(true)
    } finally {
      setZipping(false)
    }
  }

  return (
    <div className="space-y-6">
      <Panel>
        <div className="grid gap-5 @2xl:grid-cols-2 @2xl:items-end">
          <div className="space-y-2">
            <p className="text-sm font-medium">Convert to</p>
            <Segmented
              label="Convert to"
              value={settings.format}
              options={FORMAT_OPTIONS}
              onChange={(format) => change({ format })}
            />
          </div>
          {hasQuality && (
            <SliderField
              label="Quality"
              value={settings.quality}
              min={10}
              max={100}
              unit="%"
              onChange={(quality) => change({ quality })}
            />
          )}
          {settings.format === "ico" && (
            <SelectField
              label="Icon size"
              value={settings.icoSize}
              options={ICO_SIZES}
              onChange={(icoSize) => change({ icoSize })}
            />
          )}
        </div>
      </Panel>

      <Dropzone
        multiple
        compact={items.length > 0}
        accept="image/*,.ico,.avif"
        title={items.length ? "Add more images" : "Choose images"}
        hint="Drop images here or browse. Animated GIFs become a still image."
        onFiles={(files) => batch.add(files, settings)}
      />
      {skipped.length > 0 && (
        <Notice tone="error" onDismiss={batch.clearSkipped}>
          Not images, so skipped: {skipped.join(", ")}
        </Notice>
      )}
      {zipError && (
        <Notice tone="error" onDismiss={() => setZipError(false)}>
          The ZIP could not be created. Download the images one by one.
        </Notice>
      )}

      {items.length > 0 && (
        <Panel
          title={`${items.length} ${items.length === 1 ? "image" : "images"}`}
          action={
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" onClick={batch.clear}>
                Remove all
              </Button>
              {items.length > 1 && (
                <RunButton
                  size="sm"
                  icon={Download}
                  busy={zipping}
                  busyLabel="Packing…"
                  disabled={busy || !done.length}
                  onClick={saveAll}
                  className="w-auto"
                >
                  Download all
                </RunButton>
              )}
            </div>
          }
        >
          <ul className="divide-y">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="size-14 shrink-0 overflow-hidden rounded-md checkerboard">
                  {item.thumbnail && (
                    <BlobImage
                      blob={item.thumbnail}
                      className="size-full object-contain"
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate font-medium" title={item.file.name}>
                    {item.file.name}
                  </p>
                  {item.error ? (
                    <p className="text-sm text-destructive">{item.error}</p>
                  ) : (
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {item.width > 0 && `${item.width} × ${item.height}, `}
                      {formatBytes(item.file.size)}
                      {item.result && !item.busy && (
                        <> to {formatBytes(item.result.blob.size)}</>
                      )}
                    </p>
                  )}
                </div>
                <div className="flex w-full items-center gap-2 @2xl:w-auto">
                  <SelectField
                    hideLabel
                    label={`Format for ${item.file.name}`}
                    value={item.settings.format}
                    options={FORMAT_OPTIONS}
                    onChange={(format) =>
                      batch.update(item, { ...item.settings, format })
                    }
                    className="flex-1 @2xl:w-28 @2xl:flex-none"
                  />
                  <Button
                    variant="outline"
                    disabled={!item.result || item.busy}
                    aria-label={`Download ${item.result?.name ?? item.file.name}`}
                    onClick={() =>
                      item.result &&
                      downloadBlob(item.result.blob, item.result.name)
                    }
                    className="flex-1 @2xl:flex-none"
                  >
                    {item.busy ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Download />
                    )}
                    Download
                  </Button>
                  <IconAction
                    icon={Trash2}
                    label={`Remove ${item.file.name}`}
                    onClick={() => batch.remove(item)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
