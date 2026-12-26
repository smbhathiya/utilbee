const words =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "word" })
    : null
const letters =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null

function listWords(text: string): string[] {
  // Spaces decide first, so "don't" and "e-mail" stay one word. Languages
  // without spaces are then split by the browser's own dictionary.
  const found: string[] = []
  for (const chunk of text.split(/[\s\u2014\u2013/]+/)) {
    if (!/[\p{L}\p{N}]/u.test(chunk)) continue
    if (
      words &&
      /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]/u.test(
        chunk
      )
    ) {
      for (const part of words.segment(chunk)) {
        if (part.isWordLike) found.push(part.segment)
      }
    } else found.push(chunk)
  }
  return found
}

/** What people see as one character, so an emoji counts once. */
function countCharacters(text: string) {
  if (/^[\x00-\x7f]*$/.test(text) || !letters) {
    return [...text.replace(/\r\n/g, "\n")].length
  }
  let count = 0
  for (const segment of letters.segment(text)) if (segment) count++
  return count
}

const COMMON = new Set(
  "a an and are as at be but by for from had has have he her his i if in is it its me my not of on or our she so that the their them they this to was we were will with you your".split(
    " "
  )
)

export function countText(text: string) {
  const list = listWords(text)
  const frequency = new Map<string, number>()
  for (const word of list) {
    const key = word
      .toLowerCase()
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}]+$/gu, "")
    if (key.length > 1 && !COMMON.has(key)) {
      frequency.set(key, (frequency.get(key) ?? 0) + 1)
    }
  }
  const has = (part: string) => /[\p{L}\p{N}]/u.test(part)
  return {
    words: list.length,
    characters: countCharacters(text),
    withoutSpaces: countCharacters(text.replace(/\s/g, "")),
    // The dot in 3.5 or example.com does not end a sentence.
    sentences: text
      .split(
        /[.!?\u2026]+["'\u201d\u2019)\]]*(?=\s|$)|[\u3002\uff01\uff1f\u0964]|\n{2,}/
      )
      .filter(has).length,
    paragraphs: text.split(/\n\s*\n/).filter((p) => p.trim()).length,
    lines: text ? text.split(/\r\n|\r|\n/).length : 0,
    top: [...frequency]
      .filter(([, count]) => count > 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8),
  }
}

export function formatDuration(minutes: number) {
  const seconds = Math.round(minutes * 60)
  if (seconds < 60) return `${seconds} sec`
  const rest = seconds % 60
  const whole = Math.floor(seconds / 60)
  if (whole >= 60) return `${Math.floor(whole / 60)} hr ${whole % 60} min`
  return rest ? `${whole} min ${rest} sec` : `${whole} min`
}

/* Letter case */

const SMALL = new Set(
  "a an and as at but by for from in nor of on or so the to up via with yet".split(
    " "
  )
)
const capital = (word: string) =>
  word.replace(/[\p{L}\p{N}]/u, (c) => c.toUpperCase())

/** Splits names such as "userID_value" into plain words. */
const nameWords = (line: string) =>
  line
    .replace(/['\u2019]/g, "")
    .replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => word.toLowerCase())

const eachLine = (change: (line: string) => string) => (text: string) =>
  text.split("\n").map(change).join("\n")

export const CASES = {
  upper: { label: "UPPER CASE", run: (t: string) => t.toUpperCase() },
  lower: { label: "lower case", run: (t: string) => t.toLowerCase() },
  sentence: {
    label: "Sentence case",
    run: (t: string) =>
      t
        .toLowerCase()
        .replace(
          /(^|[.!?\u2026]["'\u201d\u2019)]*\s+|\n\s*)([^\p{L}\p{N}\n]*)(\p{L})/gu,
          (_, a, b, c) => a + b + c.toUpperCase()
        )
        .replace(/\bi\b(?=$|['\u2019\s.,!?;:])/g, "I"),
  },
  title: {
    label: "Title Case",
    run: eachLine((line) => {
      const parts = line.toLowerCase().split(/(\s+)/)
      const last = parts.findLastIndex((p) => p.trim())
      const first = parts.findIndex((p) => p.trim())
      return parts
        .map((part, i) =>
          i !== first && i !== last && SMALL.has(part) ? part : capital(part)
        )
        .join("")
    }),
  },
  capitalized: {
    label: "Capitalize Each Word",
    run: (t: string) => t.toLowerCase().split(/(\s+)/).map(capital).join(""),
  },
  camel: {
    label: "camelCase",
    run: eachLine((line) =>
      nameWords(line)
        .map((word, i) => (i ? capital(word) : word))
        .join("")
    ),
  },
  pascal: {
    label: "PascalCase",
    run: eachLine((line) => nameWords(line).map(capital).join("")),
  },
  snake: {
    label: "snake_case",
    run: eachLine((line) => nameWords(line).join("_")),
  },
  constant: {
    label: "CONSTANT_CASE",
    run: eachLine((line) => nameWords(line).join("_").toUpperCase()),
  },
  kebab: {
    label: "kebab-case",
    run: eachLine((line) => nameWords(line).join("-")),
  },
} as const

export type CaseId = keyof typeof CASES

/* Lines */

export interface LineOptions {
  duplicates: boolean
  ignoreCase: boolean
  trim: boolean
  empty: boolean
  order: "keep" | "az" | "za" | "short"
}

export function cleanLines(text: string, options: LineOptions) {
  let lines = text ? text.split(/\r\n|\r|\n/) : []
  const before = lines.length
  if (options.trim) lines = lines.map((line) => line.trim())
  if (options.empty) lines = lines.filter((line) => line.trim())
  const filled = lines.length
  if (options.duplicates) {
    const seen = new Set<string>()
    lines = lines.filter((line) => {
      if (!line.trim()) return true // blank lines have their own option
      const key = options.ignoreCase ? line.toLowerCase() : line
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }
  const repeated = filled - lines.length
  if (options.order !== "keep") {
    const { compare } = new Intl.Collator(undefined, { numeric: true })
    lines =
      options.order === "short"
        ? lines.toSorted((a, b) => a.length - b.length || compare(a, b))
        : lines.toSorted(
            options.order === "az" ? compare : (a, b) => compare(b, a)
          )
  }
  return { text: lines.join("\n"), before, after: lines.length, repeated }
}
