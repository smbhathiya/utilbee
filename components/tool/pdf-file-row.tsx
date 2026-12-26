"use client"

import { FileText } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatBytes } from "@/lib/files"

/** The chosen PDF, with a button to pick another one. */
export function PdfFileRow({
  file,
  pageCount,
  disabled,
  onReset,
}: {
  file: File
  pageCount: number
  disabled?: boolean
  onReset: () => void
}) {
  return (
    <div className="flex items-center gap-3">
      <FileText className="size-6 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium" title={file.name}>
          {file.name}
        </p>
        <p className="text-sm text-muted-foreground">
          {pageCount} {pageCount === 1 ? "page" : "pages"},{" "}
          {formatBytes(file.size)}
        </p>
      </div>
      <Button variant="outline" size="sm" disabled={disabled} onClick={onReset}>
        Change
      </Button>
    </div>
  )
}
