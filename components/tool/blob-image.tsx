"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { PdfPreview } from "@/lib/pdf"

/** Shows an image held in memory and frees its address when it goes. */
export function BlobImage({
  blob,
  alt = "",
  ...props
}: { blob: Blob } & Omit<React.ComponentProps<"img">, "src" | "ref">) {
  const attach = useCallback(
    (img: HTMLImageElement) => {
      const url = URL.createObjectURL(blob)
      img.src = url
      return () => URL.revokeObjectURL(url)
    },
    [blob]
  )
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={attach} alt={alt} draggable={false} {...props} />
}

/** A PDF page thumbnail, drawn only once it is close to being visible. */
export function PageThumbnail({
  preview,
  page,
  className,
  style,
  fallback,
}: {
  preview: PdfPreview
  page: number
  className?: string
  style?: React.CSSProperties
  fallback?: React.ReactNode
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [blob, setBlob] = useState<Blob | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    let near = false
    let mounted = true
    let requested = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting
        if (!near || requested) return
        requested = true
        preview
          .thumbnail(page, () => mounted && near)
          .then((next) => {
            requested = false
            if (!mounted || !next) return
            setBlob(next)
            observer.disconnect()
          })
          // Previews are a bonus; the tool works without them.
          .catch((err) => console.warn("Page preview failed:", err))
      },
      { rootMargin: "300px" }
    )
    observer.observe(element)
    return () => {
      mounted = false
      observer.disconnect()
    }
  }, [preview, page])

  return (
    <span ref={ref} className="grid size-full place-items-center">
      {blob ? (
        <BlobImage blob={blob} className={className} style={style} />
      ) : (
        fallback
      )}
    </span>
  )
}
