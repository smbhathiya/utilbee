import { useEffect, useEffectEvent } from "react"

/** Runs an action on Space, unless a control has focus. */
export function useSpaceKey(action: () => void) {
  const onSpace = useEffectEvent(action)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || e.target !== document.body) return
      e.preventDefault()
      onSpace()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])
}
