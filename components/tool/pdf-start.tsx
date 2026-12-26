"use client"

import { Notice } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"

/** First step of a tool that works on one PDF. */
export function PdfStart({
  hint,
  reading,
  error,
  onFiles,
}: {
  hint: string
  reading: boolean
  error: string | null
  onFiles: (files: File[]) => void
}) {
  return (
    <div className="space-y-6">
      {error && <Notice tone="error">{error}</Notice>}
      <Dropzone
        loading={reading}
        accept="application/pdf,.pdf"
        title="Choose a PDF"
        hint={hint}
        onFiles={onFiles}
      />
    </div>
  )
}
