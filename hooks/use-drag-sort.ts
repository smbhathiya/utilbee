import { useState, type DragEvent } from "react"

/** Mouse drag sorting. Touch and keyboard users get move buttons instead. */
export function useDragSort(onMove: (from: number, to: number) => void) {
  const [from, setFrom] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)

  const reset = () => {
    setFrom(null)
    setOver(null)
  }

  return (index: number) => ({
    draggable: true,
    "data-over":
      (from !== null && over === index && from !== index) || undefined,
    "data-dragging": from === index || undefined,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.effectAllowed = "move"
      e.dataTransfer.setData("text/plain", "") // Firefox needs data to drag
      setFrom(index)
    },
    onDragOver: (e: DragEvent) => {
      if (from === null) return
      e.preventDefault()
      setOver(index)
    },
    onDrop: (e: DragEvent) => {
      if (from === null) return
      e.preventDefault()
      onMove(from, index)
      reset()
    },
    onDragEnd: reset,
  })
}
