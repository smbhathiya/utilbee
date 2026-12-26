"use client"

import { useRef } from "react"

import { cn } from "@/lib/utils"

/** Position and size as percentages of the surface the box sits on. */
export interface BoxRect {
  x: number
  y: number
  width: number
  height: number
}

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n))

const CORNERS = [
  { sx: -1, sy: -1, className: "-top-4 -left-4 cursor-nwse-resize" },
  { sx: 1, sy: -1, className: "-top-4 -right-4 cursor-nesw-resize" },
  { sx: -1, sy: 1, className: "-bottom-4 -left-4 cursor-nesw-resize" },
  { sx: 1, sy: 1, className: "-right-4 -bottom-4 cursor-nwse-resize" },
] as const

/** Moves one corner while the opposite one stays put. */
export function resizeBox(
  rect: BoxRect,
  sx: number,
  sy: number,
  x: number,
  y: number,
  ratio: number | undefined,
  min: number
): BoxRect {
  const anchorX = sx > 0 ? rect.x : rect.x + rect.width
  const anchorY = sy > 0 ? rect.y : rect.y + rect.height
  const maxWidth = sx > 0 ? 100 - anchorX : anchorX
  const maxHeight = sy > 0 ? 100 - anchorY : anchorY
  let width = clamp((x - anchorX) * sx, Math.min(min, maxWidth), maxWidth)
  let height = clamp((y - anchorY) * sy, Math.min(min, maxHeight), maxHeight)
  if (ratio) {
    // Follow the pointer along the diagonal, so thin boxes do not jump.
    width = (ratio * (width * ratio + height)) / (ratio * ratio + 1)
    width = Math.min(Math.max(width, min), maxWidth)
    width = Math.min(width, maxHeight * ratio)
    height = width / ratio
  }
  return {
    x: sx > 0 ? anchorX : anchorX - width,
    y: sy > 0 ? anchorY : anchorY - height,
    width,
    height,
  }
}

/**
 * A box that can be dragged and resized with a pointer or the keyboard.
 * Place it inside a positioned element; that element is its surface.
 */
export function MoveBox({
  rect,
  ratio,
  min = 3,
  compact = false,
  label,
  onChange,
  onRemove,
  className,
  children,
}: {
  rect: BoxRect
  /** Width divided by height, both in percent. Leave out to resize freely. */
  ratio?: number
  min?: number
  /** For small items: one handle beside the box instead of four on it. */
  compact?: boolean
  label: string
  onChange: (rect: BoxRect) => void
  onRemove?: () => void
  className?: string
  children?: React.ReactNode
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    dx: number
    dy: number
    sx?: number
    sy?: number
  } | null>(null)

  const pointAt = (e: React.PointerEvent) => {
    const surface = boxRef.current!.parentElement!.getBoundingClientRect()
    return {
      x: clamp(((e.clientX - surface.left) / surface.width) * 100, 0, 100),
      y: clamp(((e.clientY - surface.top) / surface.height) * 100, 0, 100),
    }
  }
  const moveTo = (x: number, y: number) =>
    onChange({
      ...rect,
      x: clamp(x, 0, 100 - rect.width),
      y: clamp(y, 0, 100 - rect.height),
    })

  const start = (e: React.PointerEvent, next: typeof drag.current) => {
    if (e.button !== 0) return
    e.stopPropagation()
    drag.current = next
    boxRef.current?.setPointerCapture(e.pointerId)
  }

  return (
    <div
      ref={boxRef}
      role="button"
      tabIndex={0}
      aria-label={`${label}. Arrow keys move, Shift and arrow keys resize${onRemove ? ", Delete removes" : ""}.`}
      style={{
        left: `${rect.x}%`,
        top: `${rect.y}%`,
        width: `${rect.width}%`,
        height: `${rect.height}%`,
      }}
      onPointerDown={(e) => {
        const { x, y } = pointAt(e)
        start(e, { dx: x - rect.x, dy: y - rect.y })
      }}
      onPointerMove={(e) => {
        const current = drag.current
        if (!current) return
        const { x, y } = pointAt(e)
        const { dx, dy, sx, sy } = current
        if (!sx || !sy) moveTo(x - dx, y - dy)
        else onChange(resizeBox(rect, sx, sy, x - dx, y - dy, ratio, min))
      }}
      onPointerUp={() => {
        drag.current = null
      }}
      onPointerCancel={() => {
        drag.current = null
      }}
      onKeyDown={(e) => {
        if (onRemove && (e.key === "Delete" || e.key === "Backspace")) {
          e.preventDefault()
          onRemove()
          return
        }
        const step = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        }[e.key]
        if (!step) return
        e.preventDefault()
        if (!e.shiftKey) {
          moveTo(rect.x + step[0], rect.y + step[1])
          return
        }
        // With a fixed shape, every arrow scales the whole box.
        const grow = step[0] + step[1]
        const width = rect.width + (ratio ? grow : step[0])
        const height = ratio ? width / ratio : rect.height + step[1]
        onChange(
          resizeBox(rect, 1, 1, rect.x + width, rect.y + height, ratio, min)
        )
      }}
      className={cn(
        "absolute cursor-move touch-none outline-2 outline-rose-600 select-none focus-visible:outline-4",
        compact && "outline-offset-4",
        className
      )}
    >
      {/* Thin items stay easy to grab with a finger. */}
      {compact && <span aria-hidden className="absolute -inset-3" />}
      {children}
      {(compact ? CORNERS.slice(-1) : CORNERS).map(
        ({ sx, sy, className: corner }) => (
          <span
            key={corner}
            aria-hidden
            onPointerDown={(e) => {
              // Keep the distance between the pointer and the exact corner.
              const { x, y } = pointAt(e)
              start(e, {
                dx: x - rect.x - (sx > 0 ? rect.width : 0),
                dy: y - rect.y - (sy > 0 ? rect.height : 0),
                sx,
                sy,
              })
            }}
            // The padding makes the small dot easy to grab.
            className={cn(
              "absolute grid size-8 place-items-center",
              corner,
              compact && "-right-6 -bottom-6"
            )}
          >
            <span className="size-3.5 rounded-full border-2 border-white bg-rose-600" />
          </span>
        )
      )}
    </div>
  )
}
