export interface JsonStats {
  bytes: number
  keys: number
  depth: number
}

export type JsonResult =
  | { ok: true; value: unknown; stats: JsonStats }
  | { ok: false; message: string; line?: number; column?: number }

export function parseJson(text: string): JsonResult {
  try {
    const value: unknown = JSON.parse(text)
    return { ok: true, value, stats: measure(value, text) }
  } catch (err) {
    const message = (err instanceof Error ? err.message : "Invalid JSON")
      .replace(/^JSON\.parse: /, "")
      .replace(/ \(line \d+ column \d+\)$/, "")
    const raw = err instanceof Error ? err.message : ""
    const lineColumn = /line (\d+) column (\d+)/i.exec(raw)
    if (lineColumn) {
      return {
        ok: false,
        message,
        line: Number(lineColumn[1]),
        column: Number(lineColumn[2]),
      }
    }
    const position = /position (\d+)/i.exec(raw)
    if (position) {
      const lines = text.slice(0, Number(position[1])).split("\n")
      return {
        ok: false,
        message,
        line: lines.length,
        column: lines[lines.length - 1].length + 1,
      }
    }
    return { ok: false, message }
  }
}

function measure(root: unknown, text: string): JsonStats {
  let keys = 0
  let depth = 0
  const stack: [unknown, number][] = [[root, 1]]
  while (stack.length) {
    const [value, level] = stack.pop()!
    if (value === null || typeof value !== "object") continue
    depth = Math.max(depth, level)
    const children = Object.values(value)
    if (!Array.isArray(value)) keys += children.length
    for (const child of children) stack.push([child, level + 1])
  }
  return { bytes: new Blob([text]).size, keys, depth }
}

const TOKENS = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g

/**
 * Re-indents valid JSON without rebuilding it from parsed values, so long
 * numbers such as 12345678901234567890 are not rounded. An empty indent
 * minifies.
 */
export function formatJson(text: string, indent: string) {
  const tokens = text.match(TOKENS) ?? []
  if (!indent) return tokens.join("")
  let level = 0
  let out = ""
  const newLine = () => "\n" + indent.repeat(level)
  tokens.forEach((token, i) => {
    if (token === "{" || token === "[") {
      out += token
      const next = tokens[i + 1]
      level++
      if (next !== "}" && next !== "]") out += newLine()
    } else if (token === "}" || token === "]") {
      level--
      const previous = tokens[i - 1]
      if (previous !== "{" && previous !== "[") out += newLine()
      out += token
    } else if (token === ",") {
      out += token + newLine()
    } else {
      out += token === ":" ? ": " : token
    }
  })
  return out
}
