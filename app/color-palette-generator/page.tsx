"use client"

import { useState } from "react"
import { Lock, LockOpen, RefreshCw } from "lucide-react"

import {
  ColorField,
  CopyButton,
  Panel,
  Segmented,
  SelectField,
} from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { useSpaceKey } from "@/hooks/use-space-key"
import { contrast, hexToHsl, hslToHex, readableOn, type HSL } from "@/lib/color"

const ROLES = ["Primary", "Secondary", "Accent", "Light", "Dark"] as const

type Harmony =
  | "random"
  | "monochromatic"
  | "analogous"
  | "complementary"
  | "triadic"
  | "tetradic"

const HARMONIES: { value: Harmony; label: string }[] = [
  { value: "random", label: "Vibrant" },
  { value: "monochromatic", label: "Monochromatic (one hue)" },
  { value: "analogous", label: "Analogous (neighbors)" },
  { value: "complementary", label: "Complementary (opposites)" },
  { value: "triadic", label: "Triadic (three hues)" },
  { value: "tetradic", label: "Tetradic (four hues)" },
]

const ADJUSTMENTS = [
  { label: "Lighter", s: 0, l: 5 },
  { label: "Darker", s: 0, l: -5 },
  { label: "Vivid", s: 8, l: 0 },
  { label: "Muted", s: -8, l: 0 },
]

const limit = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n))

const randomColor = (): HSL => ({
  h: Math.floor(Math.random() * 360),
  s: 50 + Math.floor(Math.random() * 40),
  l: 40 + Math.floor(Math.random() * 25),
})

/** One color for each role, built around `base`. */
function buildPalette(harmony: Harmony, { h, s, l }: HSL): HSL[] {
  const brand: Record<Harmony, HSL[]> = {
    random: [
      { h: h + 40, s: limit(s - 15, 20), l: limit(l - 10, 30) },
      { h: h + 180, s: limit(s + 15), l },
    ],
    monochromatic: [
      { h, s: limit(s - 15, 10), l: limit(l - 15, 20) },
      { h, s: limit(s + 15), l: limit(l + 15, 0, 85) },
    ],
    analogous: [
      { h: h + 30, s, l },
      { h: h - 30, s: limit(s + 10), l },
    ],
    complementary: [
      { h, s: limit(s - 20, 10), l: limit(l - 12, 20) },
      { h: h + 180, s, l },
    ],
    triadic: [
      { h: h + 120, s, l },
      { h: h + 240, s: limit(s + 10), l },
    ],
    tetradic: [
      { h: h + 90, s, l },
      { h: h + 180, s, l },
    ],
  }
  return [
    { h, s, l },
    ...brand[harmony],
    { h, s: 10, l: 96 },
    harmony === "tetradic" ? { h: h + 270, s, l: 12 } : { h, s: 15, l: 12 },
  ]
}

type ExportFormat = "hex" | "css" | "tailwind" | "json"

function exportPalette(format: ExportFormat, colors: string[]) {
  const names = ROLES.map((role) => role.toLowerCase())
  switch (format) {
    case "css":
      return `:root {\n${names.map((n, i) => `  --color-${n}: ${colors[i]};`).join("\n")}\n}`
    case "tailwind":
      return `@theme {\n${names.map((n, i) => `  --color-brand-${n}: ${colors[i]};`).join("\n")}\n}`
    case "json":
      return JSON.stringify(
        Object.fromEntries(names.map((n, i) => [n, colors[i]])),
        null,
        2
      )
    default:
      return colors.join(", ")
  }
}

export default function ColorPaletteGenerator() {
  const [colors, setColors] = useState([
    "#3B82F6",
    "#60A5FA",
    "#F59E0B",
    "#F0F6FF",
    "#1E3A8A",
  ])
  const [locked, setLocked] = useState<boolean[]>(ROLES.map(() => false))
  const [harmony, setHarmony] = useState<Harmony>("random")
  const [format, setFormat] = useState<ExportFormat>("hex")
  const [darkPreview, setDarkPreview] = useState(false)

  const generate = () => {
    const lockedIndex = locked.indexOf(true)
    const base =
      harmony !== "random" && lockedIndex >= 0
        ? hexToHsl(colors[lockedIndex])
        : randomColor()
    const next = buildPalette(harmony, base)
    setColors(colors.map((c, i) => (locked[i] ? c : hslToHex(next[i]))))
  }
  useSpaceKey(generate)

  const setColor = (index: number, hex: string) =>
    setColors(colors.map((c, i) => (i === index ? hex.toUpperCase() : c)))

  const [primary, secondary, accent, light, dark] = colors
  const page = darkPreview ? dark : light
  const ink = darkPreview ? light : dark
  const code = exportPalette(format, colors)
  const pairs = [
    { label: "Dark text on light", a: dark, b: light },
    { label: "Primary on light", a: primary, b: light },
    { label: "Primary on dark", a: primary, b: dark },
    { label: "Accent on dark", a: accent, b: dark },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <SelectField
          label="Harmony"
          value={harmony}
          options={HARMONIES}
          onChange={setHarmony}
          className="w-full @lg:w-72"
        />
        <Button onClick={generate} className="h-11 flex-1 @lg:flex-none">
          <RefreshCw /> New palette
        </Button>
        <p className="text-sm text-muted-foreground @lg:pb-3 pointer-coarse:hidden">
          or press Space
        </p>
      </div>

      <ul className="grid gap-3 @lg:grid-cols-2 @4xl:grid-cols-5">
        {colors.map((hex, i) => {
          const role = ROLES[i]
          return (
            <li
              key={role}
              className="min-w-0 overflow-hidden rounded-xl border bg-card"
            >
              <div
                className="flex items-start justify-between p-3 @4xl:h-40"
                style={{ backgroundColor: hex, color: readableOn(hex) }}
              >
                <div>
                  <p className="font-medium">{role}</p>
                  <p className="font-mono text-sm">{hex}</p>
                </div>
                <button
                  type="button"
                  aria-pressed={locked[i]}
                  aria-label={`Keep ${role.toLowerCase()} color`}
                  title={locked[i] ? "Locked" : "Lock this color"}
                  onClick={() =>
                    setLocked(locked.map((l, n) => (n === i ? !l : l)))
                  }
                  className="-m-1 grid size-11 place-items-center rounded-lg outline-none hover:bg-current/15 focus-visible:ring-3 focus-visible:ring-current"
                >
                  {locked[i] ? (
                    <Lock className="size-5" />
                  ) : (
                    <LockOpen className="size-5 opacity-70" />
                  )}
                </button>
              </div>
              <div className="space-y-3 p-3">
                <ColorField
                  label={`${role} value`}
                  value={hex}
                  onChange={(next) => setColor(i, next)}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  {ADJUSTMENTS.map((change) => (
                    <Button
                      key={change.label}
                      variant="outline"
                      size="sm"
                      aria-label={`${change.label} ${role.toLowerCase()}`}
                      onClick={() => {
                        const hsl = hexToHsl(hex)
                        setColor(
                          i,
                          hslToHex({
                            h: hsl.h,
                            s: limit(hsl.s + change.s),
                            l: limit(hsl.l + change.l, 2, 98),
                          })
                        )
                      }}
                    >
                      {change.label}
                    </Button>
                  ))}
                </div>
                <CopyButton
                  size="sm"
                  text={hex}
                  label="Copy hex"
                  className="w-full"
                />
              </div>
            </li>
          )
        })}
      </ul>

      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <Panel
          title="Preview"
          action={
            <Segmented
              size="sm"
              label="Preview background"
              value={darkPreview ? "dark" : "light"}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
              onChange={(next) => setDarkPreview(next === "dark")}
            />
          }
        >
          <div
            className="rounded-lg border p-5"
            style={{ backgroundColor: page, color: ink }}
          >
            <p className="text-xl font-semibold">Weekend market</p>
            <p className="mt-1">Fresh bread, honey and flowers from 8 am.</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm font-medium">
              {[
                { text: "Get directions", color: primary },
                { text: "See stalls", color: secondary },
                { text: "Open today", color: accent },
              ].map((item) => (
                <span
                  key={item.text}
                  className="rounded-md px-3 py-2"
                  style={{
                    backgroundColor: item.color,
                    color: readableOn(item.color),
                  }}
                >
                  {item.text}
                </span>
              ))}
            </div>
          </div>
          <h3 className="mt-5 font-medium">Text contrast</h3>
          <ul className="mt-2 divide-y">
            {pairs.map((pair) => {
              // Rounded down, so 4.49 never reads as a pass.
              const ratio = Math.floor(contrast(pair.a, pair.b) * 10) / 10
              return (
                <li
                  key={pair.label}
                  className="flex items-center gap-3 py-2 text-sm"
                >
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-md border font-semibold"
                    style={{ color: pair.a, backgroundColor: pair.b }}
                    aria-hidden
                  >
                    Aa
                  </span>
                  <span className="min-w-0 flex-1">{pair.label}</span>
                  <span className="text-right text-muted-foreground tabular-nums">
                    {ratio.toFixed(1)}:1,{" "}
                    {ratio >= 4.5
                      ? "good for text"
                      : ratio >= 3
                        ? "large text only"
                        : "too low"}
                  </span>
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Export" action={<CopyButton size="sm" text={code} />}>
          <Segmented
            label="Export format"
            value={format}
            options={[
              { value: "hex", label: "Hex" },
              { value: "css", label: "CSS" },
              { value: "tailwind", label: "Tailwind" },
              { value: "json", label: "JSON" },
            ]}
            onChange={setFormat}
          />
          <pre className="mt-4 overflow-x-auto rounded-lg border bg-muted/50 p-4 font-mono text-sm leading-relaxed">
            {code}
          </pre>
        </Panel>
      </div>
    </div>
  )
}
