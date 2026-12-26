export type Delimiter = "," | ";" | "\t" | "|"

/** Picks the separator that appears most in the first line, outside quotes. */
export function detectDelimiter(text: string): Delimiter {
  const counts: Record<Delimiter, number> = { ",": 0, ";": 0, "\t": 0, "|": 0 }
  let quoted = false
  for (const char of text) {
    if (char === '"') quoted = !quoted
    else if (char === "\n" && !quoted) break
    else if (!quoted && char in counts) counts[char as Delimiter]++
  }
  return (Object.keys(counts) as Delimiter[]).reduce((best, next) =>
    counts[next] > counts[best] ? next : best
  )
}

export function parseCsv(input: string, delimiter: Delimiter): string[][] {
  const text = input.replace(/^\uFEFF/, "")
  const rows: string[][] = []
  let row: string[] = []
  let i = 0
  let line = 1

  for (;;) {
    let cell = ""
    if (text[i] === '"') {
      const startLine = line
      i++
      for (;;) {
        if (i >= text.length) {
          throw new Error(
            `The quote opened on line ${startLine} is not closed.`
          )
        }
        if (text[i] === '"') {
          if (text[i + 1] !== '"') break
          cell += '"'
          i += 2
          continue
        }
        if (text[i] === "\n") line++
        cell += text[i++]
      }
      i++
    }
    // Plain text, also when some follows a closing quote.
    const start = i
    while (
      i < text.length &&
      text[i] !== delimiter &&
      text[i] !== "\n" &&
      text[i] !== "\r"
    ) {
      i++
    }
    row.push(cell + text.slice(start, i))
    if (text[i] === delimiter) {
      i++
      continue
    }
    // Skip empty lines.
    if (row.length > 1 || row[0] !== "") rows.push(row)
    row = []
    if (i >= text.length) return rows
    i += text[i] === "\r" && text[i + 1] === "\n" ? 2 : 1
    line++
    if (i >= text.length) return rows
  }
}

/** Keeps anything that would lose information as text, such as 007. */
function toValue(cell: string): unknown {
  const text = cell.trim()
  if (text === "true") return true
  if (text === "false") return false
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(text)) {
    const value = Number(text)
    if (Math.abs(value) <= Number.MAX_SAFE_INTEGER && text.length <= 16) {
      return value
    }
  }
  return cell
}

export function csvToJson(
  text: string,
  options: { delimiter: Delimiter; header: boolean; convert: boolean }
): unknown[] {
  const rows = parseCsv(text, options.delimiter)
  const read = options.convert ? toValue : (cell: string) => cell
  if (!options.header) return rows.map((row) => row.map(read))
  if (!rows.length) return []

  const seen = new Map<string, number>()
  const names = rows[0].map((cell, i) => {
    const name = cell.trim() || `column${i + 1}`
    const count = (seen.get(name) ?? 0) + 1
    seen.set(name, count)
    return count > 1 ? `${name}_${count}` : name
  })
  return rows.slice(1).map((row) => {
    const cells: [string, unknown][] = names.map((name, i) => [
      name,
      read(row[i] ?? ""),
    ])
    row
      .slice(names.length)
      .forEach((cell, i) =>
        cells.push([`column${names.length + i + 1}`, read(cell)])
      )
    return Object.fromEntries(cells)
  })
}

export function jsonToCsv(text: string, delimiter: Delimiter): string {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (err) {
    throw new Error(
      `This is not valid JSON. ${err instanceof Error ? err.message : ""}`
    )
  }
  const list = Array.isArray(data) ? data : [data]
  if (!list.length) return ""

  const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v)
  const write = (value: unknown) => {
    const cell =
      value === null || value === undefined
        ? ""
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value)
    return cell.includes(delimiter) || /["\r\n]|^\s|\s$/.test(cell)
      ? `"${cell.replaceAll('"', '""')}"`
      : cell
  }

  let rows: unknown[][]
  if (list.every(isRecord)) {
    const names = [...new Set(list.flatMap((item) => Object.keys(item)))]
    rows = [
      names,
      ...list.map((item) =>
        names.map((name) => (Object.hasOwn(item, name) ? item[name] : ""))
      ),
    ]
  } else {
    rows = list.map((item) => (Array.isArray(item) ? item : [item]))
  }
  return rows.map((row) => row.map(write).join(delimiter)).join("\r\n")
}
