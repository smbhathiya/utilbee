"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Download, ImageIcon } from "lucide-react"

import {
  ColorField,
  CopyButton,
  EmptyState,
  Field,
  Notice,
  Panel,
  Segmented,
  SliderField,
} from "@/components/tool/controls"
import { Dropzone } from "@/components/tool/dropzone"
import { IconAction, RunButton } from "@/components/tool/file-parts"
import { Input } from "@/components/ui/input"
import { downloadBlob, downloadZip, isImageFile } from "@/lib/files"
import {
  canvasToBlob,
  createCanvas,
  drawContained,
  encodeIco,
  imageSize,
  loadImage,
} from "@/lib/image"

type Mode = "image" | "text" | "emoji"
type Shape = "rounded" | "circle" | "square"

interface Design {
  mode: Mode
  image: HTMLImageElement | null
  text: string
  emoji: string
  fontSize: number
  textColor: string
  background: string
  shape: Shape
}

interface Icon {
  filename: string
  size: number
  blob: Blob
  url: string
}

const MASTER = 512
const PNG_SIZES = [
  { filename: "favicon-16x16.png", size: 16, use: "Browser tab" },
  {
    filename: "favicon-32x32.png",
    size: 32,
    use: "Browser tab, sharp screens",
  },
  { filename: "apple-touch-icon.png", size: 180, use: "iPhone home screen" },
  {
    filename: "android-chrome-192x192.png",
    size: 192,
    use: "Android home screen",
  },
  {
    filename: "android-chrome-512x512.png",
    size: 512,
    use: "Android splash screen",
  },
]
const ICO_SIZES = [16, 32, 48]

/** Counts what people see as one character, so emoji are not cut in half. */
const firstCharacters = (text: string, count: number) =>
  Array.from(new Intl.Segmenter().segment(text), (s) => s.segment)
    .slice(0, count)
    .join("")

function drawMaster(design: Design) {
  const { canvas, ctx } = createCanvas(MASTER, MASTER)
  if (design.mode === "image") {
    if (!design.image) return null
    const { width, height } = imageSize(design.image)
    drawContained(ctx, design.image, width, height, MASTER, MASTER)
    return canvas
  }

  const radius = { circle: MASTER / 2, rounded: 96, square: 0 }[design.shape]
  ctx.fillStyle = design.background
  ctx.beginPath()
  ctx.roundRect(0, 0, MASTER, MASTER, radius)
  ctx.fill()

  const isText = design.mode === "text"
  const label = isText ? design.text : design.emoji
  const size = isText ? (design.fontSize / 100) * 480 : 320
  ctx.font = isText
    ? `700 ${size}px system-ui, "Segoe UI", Roboto, sans-serif`
    : `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
  ctx.fillStyle = design.textColor
  ctx.textAlign = "center"
  // Center on the ink itself; fonts place letters unevenly in their box.
  const box = ctx.measureText(label)
  const y =
    MASTER / 2 +
    (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2
  ctx.fillText(label, MASTER / 2, y, MASTER * 0.9)
  return canvas
}

function resize(master: HTMLCanvasElement, size: number) {
  const { canvas, ctx } = createCanvas(size, size)
  ctx.drawImage(master, 0, 0, size, size)
  return { canvas, ctx }
}

async function createIcons(design: Design): Promise<Icon[]> {
  const master = drawMaster(design)
  if (!master) return []
  const toIcon = (filename: string, size: number, blob: Blob): Icon => ({
    filename,
    size,
    blob,
    url: URL.createObjectURL(blob),
  })
  const pngs = await Promise.all(
    PNG_SIZES.map(async ({ filename, size }) =>
      toIcon(
        filename,
        size,
        await canvasToBlob(resize(master, size).canvas, "image/png")
      )
    )
  )
  const ico = encodeIco(
    ICO_SIZES.map((size) =>
      resize(master, size).ctx.getImageData(0, 0, size, size)
    )
  )
  return [...pngs, toIcon("favicon.ico", 48, ico)]
}

const release = (icons: Icon[]) =>
  icons.forEach((icon) => URL.revokeObjectURL(icon.url))

export default function FaviconGenerator() {
  const textId = useId()
  const nameId = useId()
  const shortNameId = useId()

  const [mode, setMode] = useState<Mode>("image")
  const [fileName, setFileName] = useState("")
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [text, setText] = useState("UB")
  const [emoji, setEmoji] = useState("🐝")
  const [fontSize, setFontSize] = useState(60)
  const [textColor, setTextColor] = useState("#FFFFFF")
  const [background, setBackground] = useState("#E11D48")
  const [shape, setShape] = useState<Shape>("rounded")
  const [appName, setAppName] = useState("My web app")
  const [shortName, setShortName] = useState("Web app")
  const [themeColor, setThemeColor] = useState("#E11D48")

  const [result, setResult] = useState<{ design: Design; icons: Icon[] }>()
  const [zipping, setZipping] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const design = useMemo<Design>(
    () => ({
      mode,
      image,
      text,
      emoji,
      fontSize,
      textColor,
      background,
      shape,
    }),
    [mode, image, text, emoji, fontSize, textColor, background, shape]
  )

  // The last icons stay on screen until the new ones replace them.
  const shown = useRef<Icon[]>([])
  useEffect(() => {
    let active = true
    createIcons(design)
      .then((icons) => {
        if (!active) return release(icons)
        release(shown.current)
        shown.current = icons
        setResult({ design, icons })
      })
      .catch((err) => {
        console.error(err)
        if (active) setError("The icons could not be created.")
      })
    return () => {
      active = false
    }
  }, [design])
  useEffect(
    () => () => {
      release(shown.current)
      shown.current = []
    },
    []
  )

  const chooseImage = async ([file]: File[]) => {
    const url = URL.createObjectURL(file)
    try {
      if (!isImageFile(file)) throw new Error("Not an image")
      const next = await loadImage(url)
      await next.decode().catch(() => {}) // drawable before its URL is freed
      setImage(next)
      setFileName(file.name)
      setError(null)
    } catch {
      setError(
        `"${file.name}" could not be read. Choose a PNG, JPG, SVG or WebP.`
      )
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  const headTags = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="${themeColor}">`

  const manifest = JSON.stringify(
    {
      name: appName.trim() || "My web app",
      short_name: shortName.trim() || appName.trim() || "Web app",
      icons: [192, 512].map((size) => ({
        src: `/android-chrome-${size}x${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
      })),
      theme_color: themeColor,
      background_color: "#ffffff",
      display: "standalone",
    },
    null,
    2
  )

  const icons = result?.icons ?? []
  const hasDesign = mode !== "image" || image !== null
  // Never let an earlier design be downloaded while the new one is drawn.
  const ready = hasDesign && icons.length > 0 && result?.design === design

  const downloadPackage = async () => {
    setZipping(true)
    setError(null)
    try {
      await downloadZip(
        [
          ...icons.map((icon) => ({ name: icon.filename, blob: icon.blob })),
          { name: "site.webmanifest", blob: new Blob([manifest]) },
          {
            name: "how-to-install.txt",
            blob: new Blob([
              `1. Copy these files to the root folder of your website.\n2. Paste these tags inside <head>:\n\n${headTags}\n`,
            ]),
          },
        ],
        "favicons.zip"
      )
    } catch (err) {
      console.error(err)
      setError("The ZIP could not be created. Download the icons one by one.")
    } finally {
      setZipping(false)
    }
  }

  const largest = icons.find((icon) => icon.size === 192)
  const smallest = icons.find((icon) => icon.size === 32)

  return (
    <div className="space-y-6">
      {error && (
        <Notice tone="error" onDismiss={() => setError(null)}>
          {error}
        </Notice>
      )}
      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <Panel title="Design">
            <div className="space-y-5">
              <Segmented
                label="Make the icon from"
                value={mode}
                options={[
                  { value: "image", label: "Image" },
                  { value: "text", label: "Letters" },
                  { value: "emoji", label: "Emoji" },
                ]}
                onChange={setMode}
              />
              {mode === "image" ? (
                <Dropzone
                  compact={image !== null}
                  accept="image/*"
                  title={image ? fileName : "Choose a logo"}
                  hint={
                    image
                      ? "Choose another image"
                      : "Square images of 512 × 512 px or larger look best."
                  }
                  onFiles={chooseImage}
                />
              ) : (
                <>
                  <Field
                    label={mode === "text" ? "Letters" : "Emoji"}
                    htmlFor={textId}
                    hint={
                      mode === "text"
                        ? "Up to 3. Fewer letters are easier to read."
                        : undefined
                    }
                  >
                    <Input
                      id={textId}
                      value={mode === "text" ? text : emoji}
                      onChange={(e) =>
                        mode === "text"
                          ? setText(firstCharacters(e.target.value, 3))
                          : // Keep the newest one, so typing replaces it.
                            setEmoji(
                              Array.from(
                                new Intl.Segmenter().segment(e.target.value),
                                (s) => s.segment
                              ).at(-1) ?? ""
                            )
                      }
                    />
                  </Field>
                  <Field label="Shape">
                    <Segmented
                      label="Shape"
                      value={shape}
                      options={[
                        { value: "rounded", label: "Rounded" },
                        { value: "circle", label: "Circle" },
                        { value: "square", label: "Square" },
                      ]}
                      onChange={setShape}
                    />
                  </Field>
                  <ColorField
                    label="Background"
                    value={background}
                    onChange={setBackground}
                  />
                  {mode === "text" && (
                    <>
                      <ColorField
                        label="Letter color"
                        value={textColor}
                        onChange={setTextColor}
                      />
                      <SliderField
                        label="Letter size"
                        value={fontSize}
                        min={30}
                        max={100}
                        unit="%"
                        onChange={setFontSize}
                      />
                    </>
                  )}
                </>
              )}
            </div>
          </Panel>

          <Panel title="App details">
            <div className="space-y-5">
              <Field label="App name" htmlFor={nameId}>
                <Input
                  id={nameId}
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                />
              </Field>
              <Field
                label="Short name"
                htmlFor={shortNameId}
                hint="Shown under the icon on a phone."
              >
                <Input
                  id={shortNameId}
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                />
              </Field>
              <ColorField
                label="Theme color"
                value={themeColor}
                onChange={setThemeColor}
              />
            </div>
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel title="Icons">
            {hasDesign && largest && smallest ? (
              <>
                <div className="flex flex-wrap items-center gap-6 rounded-lg bg-muted p-4">
                  <div className="flex w-52 max-w-full items-center gap-2 rounded-t-lg border-b-2 border-primary bg-card px-3 py-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={smallest.url} alt="" className="size-4" />
                    <span className="truncate text-sm">
                      {appName || "My web app"}
                    </span>
                  </div>
                  <div className="w-20 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={largest.url}
                      alt="Icon preview"
                      className="mx-auto size-16 rounded-2xl"
                    />
                    <span className="mt-1 block truncate text-sm">
                      {shortName || "Web app"}
                    </span>
                  </div>
                </div>
                <ul className="mt-4 divide-y">
                  {icons.map((icon) => (
                    <li
                      key={icon.filename}
                      className="flex items-center gap-3 py-2"
                    >
                      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md checkerboard">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={icon.url}
                          alt=""
                          className="max-h-full max-w-full"
                        />
                      </span>
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block font-medium wrap-anywhere">
                          {icon.filename}
                        </span>
                        <span className="block text-muted-foreground">
                          {PNG_SIZES.find((p) => p.filename === icon.filename)
                            ?.use ?? "16, 32 and 48 px in one file"}
                        </span>
                      </span>
                      <IconAction
                        icon={Download}
                        label={`Download ${icon.filename}`}
                        disabled={!ready}
                        onClick={() => downloadBlob(icon.blob, icon.filename)}
                      />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <EmptyState icon={ImageIcon}>
                Choose an image to see your icons.
              </EmptyState>
            )}
            <RunButton
              icon={Download}
              busy={zipping}
              busyLabel="Packing…"
              disabled={!ready}
              onClick={downloadPackage}
              className="mt-4"
            >
              Download all as ZIP
            </RunButton>
          </Panel>

          <Panel
            title="Tags for your page"
            action={<CopyButton size="sm" text={headTags} />}
          >
            <p className="mb-3 text-sm text-muted-foreground">
              Paste these inside the head of your HTML.
            </p>
            <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-4 font-mono text-sm leading-relaxed">
              {headTags}
            </pre>
          </Panel>
        </div>
      </div>
    </div>
  )
}
