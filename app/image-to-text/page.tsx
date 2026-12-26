"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Download, ScanText, Trash2 } from "lucide-react"

import { BlobImage } from "@/components/tool/blob-image"
import {
  CopyButton,
  Notice,
  Panel,
  SelectField,
} from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { IconAction, RunButton } from "@/components/tool/file-parts"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { createId, downloadBlob, isImageFile } from "@/lib/files"
import { OCR_LANGUAGES, readText, type OcrLanguage } from "@/lib/ocr"

export default function ImageToText() {
  const textId = useId()
  const [images, setImages] = useState<{ id: string; file: File }[]>([])
  const [language, setLanguage] = useState<OcrLanguage>("eng")
  const [progress, setProgress] = useState<{
    file: number
    share: number
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])

  const addFiles = (files: File[]) => {
    const accepted = files.filter(isImageFile)
    setError(
      accepted.length < files.length ? "Only images can be read here." : null
    )
    setImages((list) => [
      ...list,
      ...accepted.map((file) => ({ id: createId(), file })),
    ])
  }

  const read = async () => {
    const controller = new AbortController()
    abort.current = controller
    setBusy(true)
    setError(null)
    try {
      const results = await readText(
        images.map((image) => image.file),
        language,
        controller.signal,
        setProgress
      )
      if (controller.signal.aborted) return
      const failed = results.filter((r) => r.failed)
      if (failed.length) {
        setError(`Could not be read: ${failed.map((r) => r.name).join(", ")}`)
      }
      setText(
        results
          .map((r) => r.text)
          .filter(Boolean)
          .join("\n\n")
      )
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : "Something went wrong.")
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusy(false)
        setProgress(null)
      }
    }
  }

  return (
    <div className="space-y-6">
      <Dropzone
        multiple
        loading={busy}
        compact={images.length > 0}
        accept="image/*,.avif"
        title={images.length ? "Add more images" : "Choose images"}
        hint="Sharp, straight pictures of printed text work best. You can also paste a screenshot."
        onFiles={addFiles}
      />
      {error && (
        <Notice tone="error" onDismiss={() => setError(null)}>
          {error}
        </Notice>
      )}
      {images.length > 0 && (
        <div className="grid items-start gap-6 @3xl:grid-cols-[20rem_minmax(0,1fr)]">
          <Panel>
            <div className="space-y-5">
              <ul className="max-h-72 space-y-2 overflow-y-auto">
                {images.map(({ id, file }) => (
                  <li key={id} className="flex items-center gap-3">
                    <BlobImage
                      blob={file}
                      className="size-12 shrink-0 rounded-md bg-muted object-contain"
                    />
                    <span
                      className="min-w-0 flex-1 truncate text-sm"
                      title={file.name}
                    >
                      {file.name}
                    </span>
                    <IconAction
                      icon={Trash2}
                      label={`Remove ${file.name}`}
                      disabled={busy}
                      onClick={() =>
                        setImages((list) => list.filter((i) => i.id !== id))
                      }
                    />
                  </li>
                ))}
              </ul>
              <SelectField
                label="Language of the text"
                value={language}
                options={OCR_LANGUAGES}
                onChange={setLanguage}
              />
              <RunButton
                icon={ScanText}
                busy={busy}
                busyLabel={
                  progress
                    ? images.length > 1
                      ? `Image ${progress.file + 1} of ${images.length}, ${Math.round(progress.share * 100)}%`
                      : `Reading, ${Math.round(progress.share * 100)}%`
                    : "Getting ready…"
                }
                onClick={read}
              >
                Read text
              </RunButton>
              <p className="text-sm text-muted-foreground">
                The first use of each language downloads a few megabytes. Your
                images are not uploaded.
              </p>
            </div>
          </Panel>
          <Panel>
            <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-2">
              <label htmlFor={textId} className="text-lg font-semibold">
                Text
              </label>
              <div className="flex gap-2">
                <CopyButton size="sm" text={text ?? ""} />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!text}
                  onClick={() =>
                    downloadBlob(
                      new Blob([text ?? ""], { type: "text/plain" }),
                      "text.txt"
                    )
                  }
                >
                  <Download /> Save
                </Button>
              </div>
            </div>
            <Textarea
              id={textId}
              dir="auto"
              value={text ?? ""}
              placeholder={
                text === ""
                  ? "No text was found. Check the language, or try a sharper picture."
                  : "The text appears here. You can correct it before copying."
              }
              onChange={(e) => setText(e.target.value)}
              className="field-sizing-fixed h-80 resize-y"
            />
          </Panel>
        </div>
      )}
    </div>
  )
}
