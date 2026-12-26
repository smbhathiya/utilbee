export interface PasswordOptions {
  length: number
  lower: boolean
  upper: boolean
  number: boolean
  symbol: boolean
  excludeSimilar: boolean
  pronounceable: boolean
}

const SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  number: "0123456789",
  symbol: "!@#$%^&*()_+-=[]{}|;':\",./<>?",
} as const

const SIMILAR = /[il1Lo0OI]/g

/** Unbiased random integer below `max` from the browser's secure source. */
function randomInt(max: number) {
  const limit = Math.floor(0x1_0000_0000 / max) * max
  const buffer = new Uint32Array(1)
  do crypto.getRandomValues(buffer)
  while (buffer[0] >= limit)
  return buffer[0] % max
}

const pick = (chars: string) => chars[randomInt(chars.length)]

function characterSets(options: PasswordOptions) {
  return (Object.keys(SETS) as (keyof typeof SETS)[])
    .filter((key) => options[key])
    .map((key) =>
      options.excludeSimilar ? SETS[key].replace(SIMILAR, "") : SETS[key]
    )
}

function syllableSets({ excludeSimilar }: PasswordOptions) {
  const consonants = "bcdfghjklmnpqrstvwxyz"
  const vowels = "aeiou"
  return excludeSimilar
    ? [consonants.replace(SIMILAR, ""), vowels.replace(SIMILAR, "")]
    : [consonants, vowels]
}

export function generatePassword(options: PasswordOptions) {
  const { length } = options

  if (options.pronounceable) {
    const sets = syllableSets(options)
    return Array.from({ length }, (_, i) => {
      const char = pick(sets[i % 2])
      return options.upper && i % 4 === 0 ? char.toUpperCase() : char
    }).join("")
  }

  const sets = characterSets(options)
  if (!sets.length) return ""
  const all = sets.join("")
  // One of each chosen type, the rest from everything, then shuffled.
  const chars = sets.map(pick)
  while (chars.length < length) chars.push(pick(all))
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join("")
}

/** Approximate strength in bits. */
export function passwordEntropy(options: PasswordOptions) {
  if (options.pronounceable) {
    const [consonants, vowels] = syllableSets(options)
    return Math.round(
      Math.ceil(options.length / 2) * Math.log2(consonants.length) +
        Math.floor(options.length / 2) * Math.log2(vowels.length)
    )
  }
  const pool = characterSets(options).join("").length
  return pool ? Math.round(options.length * Math.log2(pool)) : 0
}
