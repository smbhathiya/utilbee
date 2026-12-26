"use client"

import { useState } from "react"
import { Download, Shuffle } from "lucide-react"

import { ClientOnly } from "@/components/tool/client-only"
import {
  CheckRow,
  ColorField,
  CopyButton,
  Field,
  Notice,
  Panel,
  Segmented,
  SliderField,
} from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { useSpaceKey } from "@/hooks/use-space-key"
import { downloadBlob } from "@/lib/files"
import { canvasToBlob, createCanvas, freeCanvas, loadImage } from "@/lib/image"
import { cn } from "@/lib/utils"

const MAX_POINTS = 12
const CENTER = 250
const MARGIN = 10

type Fill = "gradient" | "solid" | "outline"

const createSeeds = () => Array.from({ length: MAX_POINTS }, Math.random)

/** Smooth closed path through the midpoints of randomly pushed points. */
function blobPath(
  seeds: number[],
  count: number,
  randomness: number,
  radius: number
) {
  let points = seeds.slice(0, count).map((seed, i) => {
    const angle = (i / count) * 2 * Math.PI
    const r = radius * (1 + ((seed * 2 - 1) * randomness) / 100)
    return { x: r * Math.cos(angle), y: r * Math.sin(angle) }
  })
  // Shrink the whole shape if any part would be cut off at the edge.
  const reach = Math.max(
    ...points.flatMap((p) => [Math.abs(p.x), Math.abs(p.y)])
  )
  const fit = Math.min(1, (CENTER - MARGIN) / reach)
  points = points.map((p) => ({
    x: Math.round(CENTER + p.x * fit),
    y: Math.round(CENTER + p.y * fit),
  }))

  const middle = (i: number) => {
    const a = points[i % count]
    const b = points[(i + 1) % count]
    return `${(a.x + b.x) / 2} ${(a.y + b.y) / 2}`
  }
  const curves = points.map((_, i) => {
    const corner = points[(i + 1) % count]
    return `Q ${corner.x} ${corner.y} ${middle(i + 1)}`
  })
  return `M ${middle(0)} ${curves.join(" ")} Z`
}

function BlobGenerator() {
  const [seeds, setSeeds] = useState(createSeeds)
  const [count, setCount] = useState(6)
  const [randomness, setRandomness] = useState(40)
  const [radius, setRadius] = useState(150)
  const [fill, setFill] = useState<Fill>("gradient")
  const [color1, setColor1] = useState("#E11D48")
  const [color2, setColor2] = useState("#F59E0B")
  const [angle, setAngle] = useState(135)
  const [strokeWidth, setStrokeWidth] = useState(3)
  const [showGrid, setShowGrid] = useState(true)
  const [error, setError] = useState(false)

  const shuffle = () => setSeeds(createSeeds())
  useSpaceKey(shuffle)

  const path = blobPath(seeds, count, randomness, radius)

  const createSvg = (size: string) => {
    const radians = (angle * Math.PI) / 180
    const dx = Math.cos(radians) * 50
    const dy = Math.sin(radians) * 50
    const percent = (n: number) => `${Math.round(n)}%`
    const defs =
      fill === "gradient"
        ? `\n  <defs>
    <linearGradient id="blob" x1="${percent(50 - dx)}" y1="${percent(50 - dy)}" x2="${percent(50 + dx)}" y2="${percent(50 + dy)}">
      <stop offset="0%" stop-color="${color1}" />
      <stop offset="100%" stop-color="${color2}" />
    </linearGradient>
  </defs>`
        : ""
    const paint =
      fill === "gradient"
        ? 'fill="url(#blob)"'
        : fill === "solid"
          ? `fill="${color1}"`
          : `fill="none" stroke="${color1}" stroke-width="${strokeWidth}"`
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="${size}" height="${size}">${defs}
  <path d="${path}" ${paint} />
</svg>`
  }

  const svg = createSvg("500")

  const downloadPng = async () => {
    const url = URL.createObjectURL(
      new Blob([createSvg("1000")], { type: "image/svg+xml" })
    )
    try {
      const img = await loadImage(url)
      const { canvas, ctx } = createCanvas(1000, 1000)
      ctx.drawImage(img, 0, 0, 1000, 1000)
      downloadBlob(await canvasToBlob(canvas, "image/png"), "blob.png")
      freeCanvas(canvas)
      setError(false)
    } catch {
      setError(true)
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Panel className="@3xl:sticky @3xl:top-20">
        <div
          role="img"
          aria-label="Blob preview"
          className={cn(
            "mx-auto aspect-square w-full max-w-[34rem] overflow-hidden rounded-lg border [&_svg]:size-full",
            showGrid && "checkerboard"
          )}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button onClick={shuffle} className="flex-1 basis-full @lg:basis-0">
            <Shuffle /> New shape
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            onClick={() =>
              downloadBlob(
                new Blob([svg], { type: "image/svg+xml" }),
                "blob.svg"
              )
            }
          >
            <Download /> SVG
          </Button>
          <Button variant="outline" className="flex-1" onClick={downloadPng}>
            <Download /> PNG
          </Button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <CopyButton text={svg} label="Copy SVG code" className="flex-1" />
          <CopyButton text={path} label="Copy path" className="flex-1" />
        </div>
        {error && (
          <div className="mt-4">
            <Notice tone="error">
              The PNG could not be created. Download the SVG instead.
            </Notice>
          </div>
        )}
        <p className="mt-3 text-sm text-muted-foreground pointer-coarse:hidden">
          Press Space for a new shape.
        </p>
      </Panel>

      <Panel>
        <div className="space-y-5">
          <SliderField
            label="Points"
            value={count}
            min={3}
            max={MAX_POINTS}
            onChange={setCount}
          />
          <SliderField
            label="Irregularity"
            value={randomness}
            min={10}
            max={90}
            unit="%"
            onChange={setRandomness}
          />
          <SliderField
            label="Size"
            value={radius}
            min={80}
            max={240}
            onChange={setRadius}
          />
          <Field label="Fill">
            <Segmented
              label="Fill"
              value={fill}
              options={[
                { value: "gradient", label: "Gradient" },
                { value: "solid", label: "Solid" },
                { value: "outline", label: "Outline" },
              ]}
              onChange={setFill}
            />
          </Field>
          <ColorField
            label={fill === "gradient" ? "First color" : "Color"}
            value={color1}
            onChange={setColor1}
          />
          {fill === "gradient" && (
            <>
              <ColorField
                label="Second color"
                value={color2}
                onChange={setColor2}
              />
              <SliderField
                label="Direction"
                value={angle}
                min={0}
                max={360}
                unit="°"
                onChange={setAngle}
              />
            </>
          )}
          {fill === "outline" && (
            <SliderField
              label="Line width"
              value={strokeWidth}
              min={1}
              max={10}
              onChange={setStrokeWidth}
            />
          )}
          <CheckRow
            label="Show transparency grid"
            checked={showGrid}
            onChange={setShowGrid}
          />
        </div>
      </Panel>
    </div>
  )
}

export default function Page() {
  return (
    <ClientOnly>
      <BlobGenerator />
    </ClientOnly>
  )
}
