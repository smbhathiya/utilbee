export interface Jwt {
  header: Record<string, unknown>
  payload: Record<string, unknown>
}

function readPart(part: string, name: string): Record<string, unknown> {
  let value: unknown
  try {
    const binary = atob(part.replace(/-/g, "+").replace(/_/g, "/"))
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes))
  } catch {
    throw new Error(
      `The ${name} could not be read. Copy the whole token again.`
    )
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`The ${name} is not a JSON object.`)
  }
  return value as Record<string, unknown>
}

export function decodeJwt(text: string): Jwt {
  const token = text
    .trim()
    .replace(/^Bearer\s+/i, "")
    .replace(/\s+/g, "")
  const parts = token.split(".")
  if (parts.length === 5) {
    throw new Error(
      "This token is encrypted, so its contents cannot be read without the key."
    )
  }
  if (parts.length !== 3) {
    throw new Error("A token has three parts with dots between them.")
  }
  return {
    header: readPart(parts[0], "header"),
    payload: readPart(parts[1], "payload"),
  }
}
