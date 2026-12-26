export interface DiffPart {
  text: string
  changed: boolean
}

export type DiffRow =
  | { type: "same"; left: number; right: number; text: string }
  | { type: "removed"; left: number; parts: DiffPart[] }
  | { type: "added"; right: number; parts: DiffPart[] }

export interface DiffOptions {
  ignoreCase: boolean
  ignoreSpaces: boolean
}

type Edit = "same" | "removed" | "added"

/** Beyond this many differences, the middle is shown as fully replaced. */
const MAX_EDITS = 2000

/** Shortest list of changes between two lists (Myers' algorithm). */
export function diffLists(a: string[], b: string[]): Edit[] {
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let end = 0
  while (
    end < a.length - start &&
    end < b.length - start &&
    a[a.length - 1 - end] === b[b.length - 1 - end]
  ) {
    end++
  }
  const n = a.length - start - end
  const m = b.length - start - end
  const same = (count: number) => Array<Edit>(count).fill("same")

  const middle = (): Edit[] => {
    const replaced = [
      ...Array<Edit>(n).fill("removed"),
      ...Array<Edit>(m).fill("added"),
    ]
    if (!n || !m) return replaced
    const max = Math.min(n + m, MAX_EDITS)
    const v = new Int32Array(2 * max + 3)
    const at = (k: number) => k + max + 1
    const history: Int32Array[] = []
    for (let d = 0; d <= max; d++) {
      // Only the part that can be reached is kept, to save memory.
      history.push(v.slice(at(-d - 1), at(d + 1) + 1))
      for (let k = -d; k <= d; k += 2) {
        let x =
          k === -d || (k !== d && v[at(k - 1)] < v[at(k + 1)])
            ? v[at(k + 1)]
            : v[at(k - 1)] + 1
        while (x < n && x - k < m && a[start + x] === b[start + x - k]) x++
        v[at(k)] = x
        if (x < n || x - k < m) continue

        // Walk back from the end to find the path that was taken.
        const edits: Edit[] = []
        let px = n
        let py = m
        for (let step = d; step >= 0; step--) {
          const old = history[step]
          const get = (key: number) => old[key + step + 1]
          const diagonal = px - py
          const down =
            diagonal === -step ||
            (diagonal !== step && get(diagonal - 1) < get(diagonal + 1))
          const fromK = down ? diagonal + 1 : diagonal - 1
          const fromX = step ? get(fromK) : 0
          // The edit comes first, then the run of equal items.
          const startX = step && !down ? fromX + 1 : fromX
          for (; px > startX; px--) edits.push("same")
          if (step) edits.push(down ? "added" : "removed")
          px = fromX
          py = step ? fromX - fromK : 0
        }
        return edits.reverse()
      }
    }
    return replaced
  }
  return [...same(start), ...middle(), ...same(end)]
}

const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "word" })
    : null
const toWords = (text: string) =>
  segmenter
    ? Array.from(segmenter.segment(text), (s) => s.segment)
    : (text.match(/\s+|[^\s]+/g) ?? [])

function join(parts: DiffPart[], text: string, changed: boolean) {
  const last = parts.at(-1)
  if (last && last.changed === changed) last.text += text
  else parts.push({ text, changed })
}

export function compareTexts(
  before: string,
  after: string,
  options: DiffOptions
): DiffRow[] {
  const split = (text: string) => (text ? text.split(/\r\n|\r|\n/) : [])
  const normal = (text: string) => {
    let value = text
    if (options.ignoreSpaces) value = value.replace(/\s+/g, " ").trim()
    return options.ignoreCase ? value.toLowerCase() : value
  }
  const a = split(before)
  const b = split(after)
  const edits = diffLists(a.map(normal), b.map(normal))

  const rows: DiffRow[] = []
  let left = 0
  let right = 0
  for (let i = 0; i < edits.length;) {
    if (edits[i] === "same") {
      rows.push({
        type: "same",
        left: ++left,
        right: ++right,
        text: b[right - 1],
      })
      i++
      continue
    }
    const removed: number[] = []
    const added: number[] = []
    for (; i < edits.length && edits[i] !== "same"; i++) {
      if (edits[i] === "removed") removed.push(left++)
      else added.push(right++)
    }
    // Lines that replace each other are compared word by word.
    const oldRows: DiffRow[] = []
    const newRows: DiffRow[] = []
    for (let r = 0; r < Math.max(removed.length, added.length); r++) {
      const oldText = r < removed.length ? a[removed[r]] : null
      const newText = r < added.length ? b[added[r]] : null
      let oldParts = [{ text: oldText ?? "", changed: oldText !== null }]
      let newParts = [{ text: newText ?? "", changed: newText !== null }]
      if (
        oldText !== null &&
        newText !== null &&
        oldText.length + newText.length < 5000
      ) {
        const oldWords = toWords(oldText)
        const newWords = toWords(newText)
        const words = diffLists(oldWords.map(normal), newWords.map(normal))
        // When little is shared, marking single words is only noise.
        const shared = words.filter((w) => w === "same").length
        if (shared * 4 >= Math.max(oldWords.length, newWords.length)) {
          oldParts = []
          newParts = []
          let o = 0
          let n = 0
          for (const word of words) {
            if (word !== "added") {
              join(oldParts, oldWords[o++], word === "removed")
            }
            if (word !== "removed") {
              join(newParts, newWords[n++], word === "added")
            }
          }
        }
      }
      if (oldText !== null) {
        oldRows.push({
          type: "removed",
          left: removed[r] + 1,
          parts: oldParts,
        })
      }
      if (newText !== null) {
        newRows.push({ type: "added", right: added[r] + 1, parts: newParts })
      }
    }
    rows.push(...oldRows, ...newRows)
  }
  return rows
}
