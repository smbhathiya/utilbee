export type UrlScope = "part" | "full"

export function encodeUrl(text: string, scope: UrlScope) {
  // A lone half of an emoji cannot be encoded, so it is replaced.
  const safe = text.toWellFormed?.() ?? text
  return scope === "full" ? encodeURI(safe) : encodeURIComponent(safe)
}

export function decodeUrl(text: string, scope: UrlScope) {
  try {
    return {
      value:
        scope === "full"
          ? decodeURI(text)
          : decodeURIComponent(text.replace(/\+/g, " ")),
      error: null,
    }
  } catch {
    return {
      value: "",
      error:
        "This cannot be decoded. Look for a % that is not followed by two letters or digits.",
    }
  }
}

/** The parts of a link, or null when the text is not a link. */
export function readUrl(text: string) {
  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(text.trim())) return null
  try {
    const url = new URL(text.trim())
    return {
      host: url.host,
      path: url.pathname,
      hash: url.hash,
      params: [...url.searchParams],
    }
  } catch {
    return null
  }
}
