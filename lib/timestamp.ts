export type TimestampUnit = "seconds" | "milliseconds" | "microseconds"

const PER_MS = { seconds: 0.001, milliseconds: 1, microseconds: 1000 }

/** Reads a Unix timestamp. Its length tells which unit it is in. */
export function parseTimestamp(
  text: string
): { date: Date; unit: TimestampUnit } | null {
  const clean = text.trim().replace(/[,_\s]/g, "")
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return null
  const value = Number(clean)
  const size = Math.abs(value)
  const unit: TimestampUnit =
    size < 1e11 ? "seconds" : size < 1e14 ? "milliseconds" : "microseconds"
  const date = new Date(value / PER_MS[unit])
  return Number.isNaN(date.getTime()) ? null : { date, unit }
}

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_556_952],
  ["month", 2_629_746],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
]

export function relativeTime(date: Date, now: number) {
  const seconds = Math.round((date.getTime() - now) / 1000)
  const [unit, size] =
    STEPS.find(([, size]) => Math.abs(seconds) >= size) ?? STEPS[5]
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
    Math.trunc(seconds / size),
    unit
  )
}
