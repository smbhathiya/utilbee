import { useCallback, useEffect, useRef, useState } from "react"

/** Copies text and remembers which key was copied for a moment. */
export function useCopy(resetAfter = 1800) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    []
  )

  const copy = useCallback(
    async (text: string, key = "default") => {
      if (timer.current) clearTimeout(timer.current)
      try {
        await navigator.clipboard.writeText(text)
        setFailed(false)
      } catch {
        setFailed(true)
      }
      setCopiedKey(key)
      timer.current = setTimeout(() => {
        setCopiedKey(null)
        setFailed(false)
      }, resetAfter)
    },
    [resetAfter]
  )

  return { copiedKey, failed, copy }
}
