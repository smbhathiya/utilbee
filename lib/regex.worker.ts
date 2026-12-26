import type { RegexReply, RegexRequest } from "@/lib/regex"

const MAX_MATCHES = 1000

self.onmessage = ({ data }: MessageEvent<RegexRequest>) => {
  const { pattern, flags, text, replacement } = data
  const matches: RegexReply["matches"] = []
  const every = new RegExp(pattern, flags.includes("g") ? flags : `${flags}g`)
  let more = false
  for (const match of text.matchAll(every)) {
    if (matches.length === MAX_MATCHES) {
      more = true
      break
    }
    matches.push({
      index: match.index,
      text: match[0],
      groups: match.slice(1).map((value, i) => ({
        name: String(i + 1),
        value: value ?? null,
      })),
    })
    const names = Object.entries(match.groups ?? {})
    for (const [name, value] of names) {
      matches[matches.length - 1].groups.push({ name, value: value ?? null })
    }
    if (!flags.includes("g")) break
  }
  const reply: RegexReply = {
    matches,
    more,
    replaced: text.replace(new RegExp(pattern, flags), replacement),
  }
  self.postMessage(reply)
}
