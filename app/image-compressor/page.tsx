"use client"

import { useState } from "react"
import { Download, Eye, Loader2, Trash2 } from "lucide-react"

import {
  Field,
  Notice,
  Panel,
  Segmented,
  SelectField,
  SliderField,
} from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { IconAction, RunButton } from "@/components/tool/file-parts"
import { Modal } from "@/components/tool/modal"
import { Button } from "@/components/ui/button"
import { useImageBatch } from "@/hooks/use-image-batch"
import { baseName, downloadBlob, downloadZip, formatBytes } from "@/lib/files"
import { canvasToBlob, createCanvas, imageSize } from "@/lib/image"
import { cn } from "@/lib/utils"

type Preset = "smart" | "max" | "custom"
type Format = "auto" | "webp" | "jpeg" | "png"

interface Settings {
  preset: Preset
  quality: number
  maxDimension: number
  format: Format
}

const EXTENSIONS: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
}

async function compress(
  img: HTMLImageElement,
  file: File,
  { preset, quality, maxDimension, format }: Settings
) {
  const size = imageSize(img)
  const longest = Math.max(size.width, size.height)
  const resized = maxDimension > 0 && longest > maxDimension
  const scale = resized ? maxDimension / longest : 1
  const width = Math.max(1, Math.round(size.width * scale))
  const height = Math.max(1, Math.round(size.height * scale))
  const level =
    preset === "smart" ? 0.75 : preset === "max" ? 0.55 : quality / 100

  const draw = (type: string) => {
    const { canvas, ctx } = createCanvas(width, height)
    if (type === "image/jpeg") {
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, width, height)
    }
    ctx.drawImage(img, 0, 0, width, height)
    return canvasToBlob(canvas, type, level)
  }

  const type = `image/${format === "auto" ? "webp" : format}`
  let blob = await draw(type)
  if (blob.type !== type) {
    // This browser cannot write WebP and returned a PNG instead.
    if (format !== "auto") {
      throw new Error("This browser cannot save WebP. Choose JPG or PNG.")
    }
    if (file.type === "image/jpeg") blob = await draw("image/jpeg")
  }

  // Never hand back something bigger than what the person already has.
  if (format === "auto" && !resized && blob.size >= file.size) {
    return { blob: file, name: file.name }
  }
  return { blob, name: `${baseName(file.name)}-min.${EXTENSIONS[blob.type]}` }
}

function savedText(before: number, after: number) {
  const percent = Math.round((1 - after / before) * 100)
  if (percent > 0) return `${percent}% smaller`
  if (percent < 0) return `${-percent}% larger`
  return "Already small"
}

function Comparison({ before, after }: { before: string; after: Blob }) {
  const [url] = useState(() => URL.createObjectURL(after))
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {[
        { label: "Original", src: before },
        { label: "Compressed", src: url },
      ].map((side) => (
        <figure key={side.label} className="min-w-0">
          <div className="rounded-lg border checkerboard">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={side.src}
              alt={side.label}
              className="mx-auto max-h-[35dvh] w-full object-contain sm:max-h-[60dvh]"
            />
          </div>
          <figcaption className="mt-2 text-sm text-muted-foreground">
            {side.label}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

export default function ImageCompressor() {
  const [settings, setSettings] = useState<Settings>({
    preset: "smart",
    quality: 80,
    maxDimension: 0,
    format: "auto",
  })
  const [zipping, setZipping] = useState(false)
  const [zipError, setZipError] = useState(false)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const batch = useImageBatch(compress)
  const { items, skipped } = batch

  const change = (update: Partial<Settings>) => {
    const next = { ...settings, ...update }
    setSettings(next)
    batch.updateAll(next)
  }

  const finished = items.filter((item) => item.result && !item.busy)
  const busy = items.some((item) => item.busy)
  const before = finished.reduce((sum, i) => sum + i.file.size, 0)
  const after = finished.reduce((sum, i) => sum + i.result!.blob.size, 0)
  const preview = finished.find((item) => item.id === previewId)

  const saveAll = async () => {
    setZipError(false)
    setZipping(true)
    try {
      await downloadZip(
        finished.map((item) => item.result!),
        "compressed-images.zip"
      )
    } catch {
      setZipError(true)
    } finally {
      setZipping(false)
    }
  }

  return (
    <div className="space-y-6">
      <Panel>
        <div className="grid gap-5 @2xl:grid-cols-3">
          <Field label="Compression">
            <Segmented
              label="Compression"
              value={settings.preset}
              options={[
                { value: "smart", label: "Balanced" },
                { value: "max", label: "Smallest" },
                { value: "custom", label: "Custom" },
              ]}
              onChange={(preset) => change({ preset })}
            />
          </Field>
          <SelectField
            label="Save as"
            value={settings.format}
            options={[
              { value: "auto", label: "Best for size (WebP)" },
              { value: "webp", label: "WebP" },
              { value: "jpeg", label: "JPG" },
              { value: "png", label: "PNG (no quality loss)" },
            ]}
            onChange={(format) => change({ format })}
          />
          <SelectField
            label="Longest side"
            value={settings.maxDimension}
            options={[
              { value: 0, label: "Keep original size" },
              { value: 3840, label: "3840 px" },
              { value: 1920, label: "1920 px" },
              { value: 1280, label: "1280 px" },
              { value: 800, label: "800 px" },
            ]}
            onChange={(maxDimension) => change({ maxDimension })}
          />
        </div>
        {settings.preset === "custom" && settings.format !== "png" && (
          <div className="mt-5">
            <SliderField
              label="Quality"
              value={settings.quality}
              min={10}
              max={100}
              unit="%"
              onChange={(quality) => change({ quality })}
            />
          </div>
        )}
      </Panel>

      <Dropzone
        multiple
        compact={items.length > 0}
        accept="image/*,.avif"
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
          title={
            finished.length && !busy
              ? `${formatBytes(before)} to ${formatBytes(after)}`
              : "Compressing…"
          }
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
                  disabled={busy || !finished.length}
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
            {items.map((item) => {
              const result = item.busy ? undefined : item.result
              const grew = !!result && result.blob.size > item.file.size
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="size-14 shrink-0 overflow-hidden rounded-md checkerboard">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt=""
                      className="size-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate font-medium" title={item.file.name}>
                      {item.file.name}
                    </p>
                    {item.error ? (
                      <p className="text-sm text-destructive">{item.error}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground tabular-nums">
                        {formatBytes(item.file.size)}
                        {result && (
                          <>
                            {" "}
                            to {formatBytes(result.blob.size)},{" "}
                            <span
                              className={cn(
                                "font-medium",
                                grew ? "text-warning" : "text-success"
                              )}
                            >
                              {savedText(item.file.size, result.blob.size)}
                            </span>
                          </>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="flex w-full items-center gap-2 @2xl:w-auto">
                    <Button
                      variant="outline"
                      disabled={!result}
                      aria-label={`Download ${result?.name ?? item.file.name}`}
                      onClick={() =>
                        result && downloadBlob(result.blob, result.name)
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
                      icon={Eye}
                      label={`Compare ${item.file.name}`}
                      disabled={!result}
                      onClick={() => setPreviewId(item.id)}
                    />
                    <IconAction
                      icon={Trash2}
                      label={`Remove ${item.file.name}`}
                      onClick={() => batch.remove(item)}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>
      )}

      <Modal
        open={!!preview}
        title={preview?.file.name ?? ""}
        onClose={() => setPreviewId(null)}
        className="max-w-5xl"
      >
        {preview?.result && (
          <Comparison before={preview.url} after={preview.result.blob} />
        )}
      </Modal>
    </div>
  )
}
