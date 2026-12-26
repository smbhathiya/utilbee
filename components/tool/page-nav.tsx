"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"

import { IconAction } from "@/components/tool/file-parts"

export function PageNav({
  page,
  pageCount,
  onChange,
}: {
  page: number
  pageCount: number
  onChange: (page: number) => void
}) {
  return (
    <div className="flex items-center">
      <IconAction
        icon={ChevronLeft}
        label="Previous page"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      />
      <span className="px-1 text-sm tabular-nums" aria-live="polite">
        Page {page} of {pageCount}
      </span>
      <IconAction
        icon={ChevronRight}
        label="Next page"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      />
    </div>
  )
}
