"use client"

import { useEffect, useId, useRef, useState } from "react"

import { CheckRow, Field, Notice, Segmented } from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { Modal } from "@/components/tool/modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { loadImageFile } from "@/lib/image"
import {
  imageToStamp,
  textToStamp,
  trimToInk,
  type Stamp,
} from "@/lib/signature"
import { cn } from "@/lib/utils"

type Mode = "draw" | "type" | "upload"

const INKS = [
  { value: "#111827", label: "Black" },
  { value: "#1d3fae", label: "Blue" },
]
const SCRIPT = `italic SIZE "Segoe Script", "Snell Roundhand", "Dancing Script", "Brush Script MT", cursive`

/** A pad to sign on with a mouse, pen or finger. */
function DrawPad({
  canvasRef,
  color,
  onInk,
}: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  color: string
  onInk: (hasInk: boolean) => void
}) {
  const last = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = canvas.clientWidth * 3
    canvas.height = canvas.clientHeight * 3
  }, [canvasRef])

  const pointAt = (e: { clientX: number; clientY: number }) => {
    const canvas = canvasRef.current!
    const box = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - box.left) / box.width) * canvas.width,
      y: ((e.clientY - box.top) / box.height) * canvas.height,
    }
  }
  const lineTo = (to: { x: number; y: number }) => {
    const ctx = canvasRef.current?.getContext("2d")
    if (!ctx || !last.current) return
    ctx.strokeStyle = color
    ctx.lineWidth = 8
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.beginPath()
    ctx.moveTo(last.current.x, last.current.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
    last.current = to
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Signature pad. Draw with a mouse, pen or finger, or use Type instead."
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        last.current = pointAt(e)
        lineTo(last.current) // a tap leaves a dot
        onInk(true)
      }}
      onPointerMove={(e) => {
        if (!last.current) return
        // Fast strokes report several points at once.
        const events = e.nativeEvent.getCoalescedEvents?.() ?? []
        for (const point of events.length ? events : [e.nativeEvent]) {
          lineTo(pointAt(point))
        }
      }}
      onPointerUp={() => {
        last.current = null
      }}
      onPointerCancel={() => {
        last.current = null
      }}
      className="block h-44 w-full cursor-crosshair touch-none rounded-lg border border-input bg-white"
    />
  )
}

export function SignatureDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (stamp: Stamp) => void
}) {
  const nameId = useId()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState<Mode>("draw")
  const [ink, setInk] = useState(INKS[0].value)
  const [hasInk, setHasInk] = useState(false)
  const [name, setName] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [removeWhite, setRemoveWhite] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const clearPad = () => {
    const canvas = canvasRef.current
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height)
    setHasInk(false)
  }

  const ready = { draw: hasInk, type: !!name.trim(), upload: !!file }[mode]

  const create = async () => {
    setError(null)
    try {
      const stamp =
        mode === "draw"
          ? await trimToInk(canvasRef.current!)
          : mode === "type"
            ? await textToStamp(name.trim(), SCRIPT, ink)
            : await imageToStamp(await loadImageFile(file!), removeWhite)
      if (stamp) onCreate(stamp)
      else setError("No signature was found. Try a darker or sharper picture.")
    } catch {
      setError("This image could not be read. Choose a JPG or PNG.")
    }
  }

  return (
    <Modal
      open
      title="Add your signature"
      onClose={onClose}
      className="max-w-lg"
    >
      <div className="space-y-5">
        <Segmented
          label="How to sign"
          value={mode}
          options={[
            { value: "draw", label: "Draw" },
            { value: "type", label: "Type" },
            { value: "upload", label: "Upload" },
          ]}
          onChange={(next) => {
            setMode(next)
            setHasInk(false)
            setError(null)
          }}
        />
        {mode === "draw" && (
          <DrawPad canvasRef={canvasRef} color={ink} onInk={setHasInk} />
        )}
        {mode === "type" && (
          <>
            <Field label="Your name" htmlFor={nameId}>
              <Input
                id={nameId}
                autoComplete="name"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <p
              aria-hidden
              className="grid h-28 place-items-center overflow-hidden rounded-lg border bg-white px-4 text-4xl whitespace-nowrap"
              style={{
                color: ink,
                fontFamily: SCRIPT.replace("italic SIZE ", ""),
                fontStyle: "italic",
              }}
            >
              {name}
            </p>
          </>
        )}
        {mode === "upload" && (
          <>
            <Dropzone
              compact
              accept="image/*"
              title={file ? file.name : "Choose a picture"}
              hint="A photo of your signature on white paper works well."
              onFiles={([next]) => setFile(next)}
            />
            <CheckRow
              label="Remove the white background"
              checked={removeWhite}
              onChange={setRemoveWhite}
            />
          </>
        )}
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap items-center gap-2">
          {mode !== "upload" && (
            <Segmented
              size="sm"
              label="Ink color"
              value={ink}
              options={INKS}
              onChange={(next) => {
                setInk(next)
                // Recolor what is already drawn.
                const canvas = canvasRef.current
                const ctx = canvas?.getContext("2d")
                if (!canvas || !ctx) return
                ctx.globalCompositeOperation = "source-in"
                ctx.fillStyle = next
                ctx.fillRect(0, 0, canvas.width, canvas.height)
                ctx.globalCompositeOperation = "source-over"
              }}
            />
          )}
          {mode === "draw" && (
            <Button variant="ghost" disabled={!hasInk} onClick={clearPad}>
              Clear
            </Button>
          )}
          <Button
            disabled={!ready}
            onClick={create}
            className={cn("ml-auto max-sm:w-full")}
          >
            Use signature
          </Button>
        </div>
      </div>
    </Modal>
  )
}
