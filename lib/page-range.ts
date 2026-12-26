/** Reads "1-3, 5" into sorted page numbers, or explains what is wrong. */
export function parsePageRange(
  text: string,
  pageCount: number
): { pages: number[]; error: string | null } {
  const pages = new Set<number>()
  for (const raw of text.split(",")) {
    const part = raw.trim()
    if (!part) continue
    const match = /^(\d+)(?:\s*-\s*(\d*))?$/.exec(part)
    if (!match) {
      return { pages: [], error: `"${part}" is not a page or range.` }
    }
    const first = Number(match[1])
    // "5-" is a range still being typed.
    const last = match[2] ? Number(match[2]) : first
    const from = Math.min(first, last)
    const to = Math.max(first, last)
    if (from < 1 || to > pageCount) {
      return {
        pages: [],
        error: `This PDF has pages 1 to ${pageCount}.`,
      }
    }
    for (let page = from; page <= to; page++) pages.add(page)
  }
  return { pages: [...pages].sort((a, b) => a - b), error: null }
}

/** Writes page numbers in the short form, such as "1-3, 5". */
export function formatPageRange(pages: number[]) {
  const sorted = [...pages].sort((a, b) => a - b)
  const parts: string[] = []
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i]
    while (sorted[i + 1] === sorted[i] + 1) i++
    parts.push(start === sorted[i] ? `${start}` : `${start}-${sorted[i]}`)
  }
  return parts.join(", ")
}
