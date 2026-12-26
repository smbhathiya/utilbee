const DAY = 86_400_000

/** Whole calendar days between two dates, unaffected by clock changes. */
export function daysBetween(from: Date, to: Date) {
  return Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      DAY
  )
}

/** Adds months, stopping at the end of shorter months (31 Jan + 1 = 28 Feb). */
export function addMonths(date: Date, months: number) {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(
    target.getFullYear(),
    target.getMonth() + 1,
    0
  ).getDate()
  target.setDate(Math.min(date.getDate(), lastDay))
  return target
}

export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

/** Formats for <input type="date">, in local time. */
export function toInputDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromInputDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const date = new Date(+match[1], +match[2] - 1, +match[3])
  return date.getFullYear() >= 1900 ? date : null
}

export function formatLongDate(date: Date, weekday = false) {
  return date.toLocaleDateString("en-US", {
    weekday: weekday ? "long" : undefined,
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

/** Exact age as years, months and days. */
export function ageBetween(birth: Date, now: Date) {
  let totalMonths =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    now.getMonth() -
    birth.getMonth()
  if (addMonths(birth, totalMonths) > now) totalMonths--
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days: daysBetween(addMonths(birth, totalMonths), now),
    totalMonths,
  }
}
