"use client"

import { useEffect, useEffectEvent, useRef } from "react"

import type { PdfjsDocument, PdfjsRenderTask } from "@/lib/pdf"

/** One PDF page, drawn sharply at the width it is shown. */
export function PageCanvas({
  doc,
  page,
  zoom = 1,
  onError,
  onSize,
}: {
  doc: PdfjsDocument
  page: number
  zoom?: number
  onError: () => void
  /** Tells the caller how wide the page is compared to its height. */
  onSize?: (ratio: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reportError = useEffectEvent(onError)
  const reportSize = useEffectEvent((ratio: number) => onSize?.(ratio))

  useEffect(() => {
    let cancelled = false
    let task: PdfjsRenderTask | null = null
    const draw = async () => {
      try {
        const pdfPage = await doc.getPage(page)
        const canvas = canvasRef.current
        const ctx = canvas?.getContext("2d")
        if (cancelled || !canvas || !ctx) return
        const base = pdfPage.getViewport({ scale: 1 })
        reportSize(base.width / base.height)
        const target = Math.min(
          3000,
          Math.max(600, canvas.clientWidth * Math.min(devicePixelRatio, 2))
        )
        const viewport = pdfPage.getViewport({ scale: target / base.width })
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        task = pdfPage.render({ canvasContext: ctx, viewport })
        await task.promise
      } catch (err) {
        if (!cancelled) {
          console.error(err)
          reportError()
        }
      }
    }
    void draw()
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [doc, page, zoom])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={`Page ${page}`}
      className="block w-full bg-white"
    />
  )
}
