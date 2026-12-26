"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import { Loader2, Upload } from "lucide-react"

import { cn } from "@/lib/utils"

export function Dropzone({
  title,
  hint,
  accept,
  multiple = false,
  compact = false,
  loading = false,
  onFiles,
}: {
  title: string
  hint: string
  accept: string
  multiple?: boolean
  compact?: boolean
  loading?: boolean
  onFiles: (files: File[]) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const pass = (list: FileList | null) => {
    if (!list?.length || loading) return
    onFiles(multiple ? Array.from(list) : [list[0]])
  }

  // Copied files and screenshots can be pasted anywhere on the page.
  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    if (!e.clipboardData?.files.length) return
    e.preventDefault()
    pass(e.clipboardData.files)
  })
  useEffect(() => {
    const listener = (e: ClipboardEvent) => onPaste(e)
    window.addEventListener("paste", listener)
    return () => window.removeEventListener("paste", listener)
  }, [])

  return (
    <div
      // Only react to files, so dragging list items around is left alone.
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragging(false)
        }
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return
        e.preventDefault()
        setDragging(false)
        pass(e.dataTransfer.files)
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          pass(e.target.files)
          e.target.value = "" // lets the same file be chosen again
        }}
        className="hidden"
        tabIndex={-1}
        aria-hidden
      />
      <button
        type="button"
        disabled={loading}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex w-full items-center rounded-xl border-2 border-dashed border-input bg-card transition-colors outline-none hover:border-primary hover:bg-primary/5 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-70",
          compact
            ? "gap-3 p-4 text-left"
            : "flex-col gap-4 px-5 py-12 text-center sm:py-20",
          dragging && "border-primary bg-primary/10"
        )}
      >
        <span
          className={cn(
            "grid hex-cell shrink-0 place-items-center",
            compact ? "w-10 [&_svg]:size-5" : "w-16 [&_svg]:size-7"
          )}
          aria-hidden
        >
          {loading ? <Loader2 className="animate-spin" /> : <Upload />}
        </span>
        <span className="min-w-0">
          <span
            className={cn(
              "block font-medium",
              compact ? "text-base" : "text-lg"
            )}
          >
            {loading ? "Reading your files…" : title}
          </span>
          <span className="mt-1 block max-w-[48ch] text-sm text-balance text-muted-foreground">
            {hint}
          </span>
        </span>
      </button>
    </div>
  )
}
