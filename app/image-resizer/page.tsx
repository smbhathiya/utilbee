"use client"

import { useId, useState } from "react"
import { Crop, Download, Loader2, Trash2 } from "lucide-react"

import { BlobImage } from "@/components/tool/blob-image"
import {
  Field,
  Notice,
  NumberInput,
  Panel,
  Segmented,
  SelectField,
  SliderField,
} from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { IconAction, RunButton } from "@/components/tool/file-parts"
import { Modal } from "@/components/tool/modal"
import { MoveBox } from "@/components/tool/move-box"
import { Button } from "@/components/ui/button"
import { useImageBatch, type BatchItem } from "@/hooks/use-image-batch"
import { downloadBlob, downloadZip, formatBytes } from "@/lib/files"
import {
  centeredCrop,
  cropRatio,
  planResize,
  PRESETS,
  resizeImage,
  targetBox,
  type CropArea,
  type ResizeSettings,
  type SizeMode,
} from "@/lib/resize-image"

const MODES: { value: SizeMode; label: string }[] = [
  { value: "custom", label: "Exact pixels" },
  { value: "percent", label: "Percentage" },
  { value: "original", label: "Keep size, only crop" },
  ...(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((value) => ({
    value,
    label: PRESETS[value].label,
  })),
]
const FULL: CropArea = { x: 0, y: 0, width: 100, height: 100 }

function CropDialog({
  item,
  onClose,
  onSave,
}: {
  item: BatchItem<ResizeSettings>
  onClose: () => void
  onSave: (crop: CropArea | null) => void
}) {
  const { width, height, settings } = item
  const ratio = cropRatio(settings)
  const start = ratio ? centeredCrop(width, height, ratio) : FULL
  const [area, setArea] = useState(settings.crop ?? start)
  const size = planResize(width, height, { ...settings, crop: area })

  return (
    <Modal
      open
      title={`Crop ${item.file.name}`}
      onClose={onClose}
      className="max-w-3xl"
    >
      <div className="grid place-items-center overflow-hidden p-3">
        <div className="relative w-fit">
          <BlobImage
            blob={item.file}
            alt=""
            className="block max-h-[60dvh] max-w-full checkerboard select-none"
          />
          {/* Darkens everything outside the crop. */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="absolute shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]"
              style={{
                left: `${area.x}%`,
                top: `${area.y}%`,
                width: `${area.width}%`,
                height: `${area.height}%`,
              }}
            />
          </div>
          <MoveBox
            rect={area}
            ratio={ratio && (ratio * height) / width}
            label="Crop area"
            onChange={setArea}
          />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground tabular-nums">
          Result: {size.width} × {size.height} px
        </p>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => setArea(start)}>
            Reset
          </Button>
          <Button onClick={() => onSave(area)}>Apply crop</Button>
        </div>
      </div>
    </Modal>
  )
}

export default function ImageResizer() {
  const widthId = useId()
  const [settings, setSettings] = useState<ResizeSettings>({
    mode: "custom",
    width: 1200,
    height: 0,
    percent: 50,
    fit: "crop",
    format: "same",
    crop: null,
  })
  const [zipping, setZipping] = useState(false)
  const [zipError, setZipError] = useState(false)
  const [cropId, setCropId] = useState<string | null>(null)
  const batch = useImageBatch(resizeImage)
  const { items, skipped } = batch

  const change = (update: Partial<ResizeSettings>) => {
    const next = { ...settings, ...update }
    const sameShape = cropRatio(next) === cropRatio(settings)
    setSettings(next)
    // Hand-made crops survive as long as their shape still fits.
    items.forEach((item) =>
      batch.update(item, {
        ...next,
        crop: sameShape ? item.settings.crop : null,
      })
    )
  }

  const done = items.filter((item) => item.result && !item.busy)
  const busy = items.some((item) => item.busy)
  const cropping = items.find((item) => item.id === cropId)
  const toPixels = (text: string) =>
    Math.min(16384, Math.max(0, Math.round(Number(text)) || 0))

  const saveAll = async () => {
    setZipError(false)
    setZipping(true)
    try {
      await downloadZip(
        done.map((item) => item.result!),
        "resized-images.zip"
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
        <div className="grid gap-5 @2xl:grid-cols-2">
          <SelectField
            label="Size"
            value={settings.mode}
            options={MODES}
            onChange={(mode) => change({ mode })}
          />
          <SelectField
            label="Save as"
            value={settings.format}
            options={[
              { value: "same", label: "Same as original" },
              { value: "jpeg", label: "JPG" },
              { value: "png", label: "PNG" },
              { value: "webp", label: "WebP" },
            ]}
            onChange={(format) => change({ format })}
          />
          {settings.mode === "custom" && (
            <Field
              label="Width and height"
              htmlFor={widthId}
              hint="Leave one empty to keep the proportions."
            >
              <div className="flex gap-2">
                <NumberInput
                  id={widthId}
                  label="Width"
                  unit="px"
                  placeholder="Width"
                  value={settings.width ? String(settings.width) : ""}
                  onChange={(value) => change({ width: toPixels(value) })}
                />
                <NumberInput
                  label="Height"
                  unit="px"
                  placeholder="Auto"
                  value={settings.height ? String(settings.height) : ""}
                  onChange={(value) => change({ height: toPixels(value) })}
                />
              </div>
            </Field>
          )}
          {settings.mode === "percent" && (
            <SliderField
              label="Scale"
              value={settings.percent}
              min={5}
              max={200}
              unit="%"
              onChange={(percent) => change({ percent })}
            />
          )}
          {targetBox(settings) && (
            <Field label="If the shape is different">
              <Segmented
                label="If the shape is different"
                value={settings.fit}
                options={[
                  { value: "crop", label: "Crop" },
                  { value: "inside", label: "Fit inside" },
                  { value: "pad", label: "White border" },
                ]}
                onChange={(fit) => change({ fit })}
              />
            </Field>
          )}
        </div>
      </Panel>

      <Dropzone
        multiple
        compact={items.length > 0}
        accept="image/*,.avif"
        title={items.length ? "Add more images" : "Choose images"}
        hint="Drop images here or browse. You can adjust the crop of each one."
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
            {items.map((item) => {
              const plan =
                item.width > 0
                  ? planResize(item.width, item.height, item.settings)
                  : null
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="size-14 shrink-0 overflow-hidden rounded-md checkerboard">
                    {(item.result ? item.result.blob : item.thumbnail) && (
                      <BlobImage
                        blob={item.result ? item.result.blob : item.thumbnail!}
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
                        {plan &&
                          `${item.width} × ${item.height} to ${plan.width} × ${plan.height}`}
                        {item.result &&
                          !item.busy &&
                          `, ${formatBytes(item.result.blob.size)}`}
                      </p>
                    )}
                  </div>
                  <div className="flex w-full items-center gap-2 @2xl:w-auto">
                    <Button
                      variant="outline"
                      disabled={!plan}
                      aria-label={`Crop ${item.file.name}`}
                      onClick={() => setCropId(item.id)}
                      className="flex-1 @2xl:flex-none"
                    >
                      <Crop /> Crop
                    </Button>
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
              )
            })}
          </ul>
        </Panel>
      )}

      {cropping && (
        <CropDialog
          item={cropping}
          onClose={() => setCropId(null)}
          onSave={(crop) => {
            batch.update(cropping, { ...cropping.settings, crop })
            setCropId(null)
          }}
        />
      )}
    </div>
  )
}
