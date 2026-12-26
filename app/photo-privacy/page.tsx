"use client"

import { useEffect, useRef, useState } from "react"
import { CircleCheck, Download, Loader2, Trash2 } from "lucide-react"

import { BlobImage } from "@/components/tool/blob-image"
import { Notice, Panel } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { IconAction, RunButton } from "@/components/tool/file-parts"
import { Button } from "@/components/ui/button"
import {
  baseName,
  createId,
  downloadBlob,
  downloadZip,
  formatBytes,
} from "@/lib/files"
import { createThumbnail, loadImageFile } from "@/lib/image"
import { inspectPhoto, type PhotoReport } from "@/lib/photo-metadata"
import { cn } from "@/lib/utils"

interface Photo {
  id: string
  file: File
  thumbnail?: Blob
  report?: PhotoReport
  error?: string
}

const cleanName = (file: File) => {
  const dot = file.name.lastIndexOf(".")
  return `${baseName(file.name)}-clean${dot > 0 ? file.name.slice(dot) : ""}`
}

function PhotoCard({
  photo,
  onRemove,
}: {
  photo: Photo
  onRemove: () => void
}) {
  const { file, report, thumbnail, error } = photo
  const personal = report?.findings.filter((f) => f.personal).length ?? 0
  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-3">
        <div className="size-14 shrink-0 overflow-hidden rounded-md checkerboard">
          {thumbnail && (
            <BlobImage blob={thumbnail} className="size-full object-contain" />
          )}
        </div>
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="truncate font-medium" title={file.name}>
            {file.name}
          </h2>
          <p
            className={cn(
              "text-sm text-muted-foreground",
              (error || personal > 0) && "text-destructive"
            )}
          >
            {error ??
              (!report
                ? "Reading…"
                : personal > 0
                  ? `${personal} personal ${personal === 1 ? "detail" : "details"} found`
                  : report.findings.length
                    ? "Only technical details found"
                    : `Nothing hidden, ${formatBytes(file.size)}`)}
          </p>
        </div>
        <div className="flex w-full items-center gap-2 @2xl:w-auto">
          <Button
            variant="outline"
            disabled={!report}
            aria-label={`Download clean copy of ${file.name}`}
            onClick={() =>
              report && downloadBlob(report.clean, cleanName(file))
            }
            className="flex-1"
          >
            {report || error ? (
              <Download />
            ) : (
              <Loader2 className="animate-spin" />
            )}
            Clean copy
          </Button>
          <IconAction
            icon={Trash2}
            label={`Remove ${file.name}`}
            onClick={onRemove}
          />
        </div>
      </div>
      {report && report.findings.length > 0 && (
        <dl className="mt-4 grid gap-x-8 border-t pt-3 text-sm @2xl:grid-cols-2">
          {report.findings.map((finding, i) => (
            <div key={i} className="flex justify-between gap-4 py-1.5">
              <dt
                className={cn(
                  "shrink-0 text-muted-foreground",
                  finding.personal && "font-medium text-foreground"
                )}
              >
                {finding.label}
              </dt>
              <dd className="min-w-0 text-right wrap-anywhere">
                {finding.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Panel>
  )
}

export default function PhotoPrivacy() {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [zipping, setZipping] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const addFiles = async (files: File[]) => {
    const added = files.map<Photo>((file) => ({ id: createId(), file }))
    setPhotos((list) => [...list, ...added])
    // One at a time, so large photos do not pile up in memory.
    for (const { id, file } of added) {
      let update: Partial<Photo>
      try {
        const report = await inspectPhoto(file)
        const thumbnail = await createThumbnail(
          await loadImageFile(report.clean)
        )
        update = { report, thumbnail }
      } catch (err) {
        update = {
          error: err instanceof Error ? err.message : "Could not be read.",
        }
      }
      if (!mounted.current) return
      setPhotos((list) =>
        list.map((p) => (p.id === id ? { ...p, ...update } : p))
      )
    }
  }

  const done = photos.filter((p) => p.report)
  const reading = photos.some((p) => !p.report && !p.error)

  const saveAll = async () => {
    setZipping(true)
    setError(null)
    try {
      await downloadZip(
        done.map((p) => ({ name: cleanName(p.file), blob: p.report!.clean })),
        "clean-photos.zip"
      )
    } catch {
      setError("The ZIP could not be created. Download the photos one by one.")
    } finally {
      setZipping(false)
    }
  }

  return (
    <div className="space-y-6">
      <Dropzone
        multiple
        compact={photos.length > 0}
        accept="image/jpeg,image/png,image/webp"
        title={photos.length ? "Add more photos" : "Choose photos"}
        hint="JPG, PNG or WebP. The picture itself is not changed, so quality stays the same."
        onFiles={addFiles}
      />
      {error && (
        <Notice tone="error" onDismiss={() => setError(null)}>
          {error}
        </Notice>
      )}
      {photos.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm" aria-live="polite">
              {!reading && done.length > 0 && (
                <>
                  <CircleCheck className="size-4 text-success" aria-hidden />
                  Clean copies are ready.
                </>
              )}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setPhotos([])}>
                Remove all
              </Button>
              {photos.length > 1 && (
                <RunButton
                  size="sm"
                  icon={Download}
                  busy={zipping}
                  busyLabel="Packing…"
                  disabled={reading || !done.length}
                  onClick={saveAll}
                  className="w-auto"
                >
                  Download all
                </RunButton>
              )}
            </div>
          </div>
          {photos.map((photo) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              onRemove={() =>
                setPhotos((list) => list.filter((p) => p.id !== photo.id))
              }
            />
          ))}
        </>
      )}
    </div>
  )
}
