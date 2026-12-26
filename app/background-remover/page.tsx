"use client"

import { useEffect, useRef, useState } from "react"
import { Download, Eraser, Loader2 } from "lucide-react"

import { BlobImage } from "@/components/tool/blob-image"
import {
  ColorField,
  Field,
  Notice,
  Panel,
  Segmented,
} from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { RunButton } from "@/components/tool/file-parts"
import { BackgroundRemover, paintBehind } from "@/lib/background"
import { baseName, downloadBlob, isImageFile } from "@/lib/files"
import { loadImageFile } from "@/lib/image"
import { cn } from "@/lib/utils"

export default function BackgroundRemoverPage() {
  const [file, setFile] = useState<File | null>(null)
  const [cutout, setCutout] = useState<Blob | null>(null)
  const [view, setView] = useState<"result" | "original">("result")
  const [fill, setFill] = useState<"none" | "color">("none")
  const [color, setColor] = useState("#FFFFFF")
  const [busy, setBusy] = useState(false)
  const [download, setDownload] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const remover = useRef<BackgroundRemover | null>(null)
  const job = useRef(0)
  useEffect(
    () => () => {
      job.current++
      remover.current?.close() // frees the model's memory
    },
    []
  )

  const chooseFile = ([next]: File[]) => {
    setCutout(null)
    setView("result")
    if (!isImageFile(next)) {
      setFile(null)
      setError("Choose an image, such as a JPG or PNG.")
      return
    }
    setError(null)
    setFile(next)
  }

  const removeBackground = async () => {
    if (!file) return
    const id = ++job.current
    setBusy(true)
    setError(null)
    try {
      const img = await loadImageFile(file).catch(() => {
        throw new Error("This image could not be read.")
      })
      remover.current ??= new BackgroundRemover()
      const result = await remover.current.cut(img, setDownload)
      if (job.current === id) setCutout(result)
    } catch (err) {
      if (job.current === id) {
        setError(err instanceof Error ? err.message : "Something went wrong.")
      }
    } finally {
      if (job.current === id) {
        setBusy(false)
        setDownload(null)
      }
    }
  }

  const save = async () => {
    if (!cutout || !file) return
    try {
      const bitmap = fill === "color" ? await createImageBitmap(cutout) : null
      const blob = bitmap ? await paintBehind(bitmap, color) : cutout
      bitmap?.close()
      downloadBlob(blob, `${baseName(file.name)}-no-background.png`)
    } catch {
      setError("The picture could not be saved. Try a smaller photo.")
    }
  }

  if (!file) {
    return (
      <div className="space-y-6">
        {error && <Notice tone="error">{error}</Notice>}
        <Dropzone
          accept="image/*,.avif"
          title="Choose a photo"
          hint="People, animals and products with a clear outline work best."
          onFiles={chooseFile}
        />
      </div>
    )
  }

  const showResult = cutout && view === "result"
  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Panel>
        <div
          className={cn(
            "relative grid min-h-64 place-items-center overflow-hidden rounded-lg",
            showResult && fill === "none" ? "checkerboard" : "bg-muted"
          )}
          style={
            showResult && fill === "color"
              ? { backgroundColor: color }
              : undefined
          }
          aria-busy={busy}
        >
          <BlobImage
            blob={showResult ? cutout : file}
            alt={showResult ? "Photo without its background" : "Your photo"}
            className={cn("max-h-[65dvh] max-w-full", busy && "opacity-50")}
          />
          {busy && (
            <Loader2 className="absolute size-10 animate-spin text-primary" />
          )}
        </div>
      </Panel>

      <Panel className="@3xl:sticky @3xl:top-20">
        <div className="space-y-5">
          <Dropzone
            compact
            loading={busy}
            accept="image/*,.avif"
            title={file.name}
            hint="Choose another photo"
            onFiles={chooseFile}
          />
          {cutout ? (
            <>
              <Segmented
                label="Show"
                value={view}
                options={[
                  { value: "result", label: "Result" },
                  { value: "original", label: "Original" },
                ]}
                onChange={setView}
              />
              <Field label="New background">
                <Segmented
                  label="New background"
                  value={fill}
                  options={[
                    { value: "none", label: "Transparent" },
                    { value: "color", label: "Color" },
                  ]}
                  onChange={setFill}
                />
              </Field>
              {fill === "color" && (
                <ColorField
                  label="Background color"
                  value={color}
                  onChange={setColor}
                />
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              The first time, this downloads about 60 MB to your device. After
              that it starts right away. Your photo is not uploaded.
            </p>
          )}
          {download !== null && (
            <div>
              <p className="text-sm">
                Downloading, {Math.round(download * 100)}%
              </p>
              <progress
                aria-label="Download progress"
                value={download}
                max={1}
                className="mt-2 h-2 w-full accent-primary"
              />
            </div>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          {cutout ? (
            <RunButton icon={Download} busy={false} busyLabel="" onClick={save}>
              Download PNG
            </RunButton>
          ) : (
            <RunButton
              icon={Eraser}
              busy={busy}
              busyLabel={
                download !== null ? "Getting ready…" : "Removing background…"
              }
              onClick={removeBackground}
            >
              Remove background
            </RunButton>
          )}
        </div>
      </Panel>
    </div>
  )
}
