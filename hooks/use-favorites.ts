import { useCallback, useSyncExternalStore } from "react"

const KEY = "utilbee_fav_tools"
const EMPTY: string[] = []
const listeners = new Set<() => void>()

let cachedRaw: string | null = null
let cached: string[] = EMPTY

function read(): string[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
  } catch {
    return cached
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : []
      cached = Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === "string")
        : EMPTY
    } catch {
      cached = EMPTY
    }
  }
  return cached
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

/** Favorite tool ids, shared by every component and synced across tabs. */
export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, read, () => EMPTY)

  const toggleFavorite = useCallback((id: string) => {
    const current = read()
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // Storage can be blocked; keep the choice for this visit.
      cached = next
    }
    listeners.forEach((listener) => listener())
  }, [])

  return { favorites, toggleFavorite }
}
