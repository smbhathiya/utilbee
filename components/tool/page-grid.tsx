"use client"

import { Check, FileText } from "lucide-react"

import { PageThumbnail } from "@/components/tool/blob-image"
import type { PdfPreview } from "@/lib/pdf"
import { cn } from "@/lib/utils"

/** Every page of a PDF as a card that can be picked. */
export function PageGrid({
  preview,
  pageCount,
  isSelected,
  disabled,
  onToggle,
}: {
  preview: PdfPreview | null
  pageCount: number
  isSelected: (page: number) => boolean
  disabled?: boolean
  onToggle: (page: number) => void
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @4xl:grid-cols-4">
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => {
        const active = isSelected(page)
        return (
          <li key={page}>
            <button
              type="button"
              aria-pressed={active}
              aria-label={`Page ${page}`}
              disabled={disabled}
              onClick={() => onToggle(page)}
              className={cn(
                "relative w-full rounded-lg border-2 p-2 transition-colors outline-none hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50",
                active && "border-primary bg-primary/5 hover:border-primary"
              )}
            >
              <span className="grid aspect-3/4 place-items-center overflow-hidden rounded bg-muted">
                {preview && (
                  <PageThumbnail
                    preview={preview}
                    page={page}
                    className="size-full object-contain"
                    fallback={
                      <FileText className="size-8 text-muted-foreground/50" />
                    }
                  />
                )}
              </span>
              <span className="mt-2 block text-sm">{page}</span>
              {active && (
                <span className="absolute top-3 right-3 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-4" />
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
