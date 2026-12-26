"use client"

import { Star } from "lucide-react"

import { useFavorites } from "@/hooks/use-favorites"
import { cn } from "@/lib/utils"

export function FavoriteButton({
  toolId,
  toolName,
  className,
}: {
  toolId: string
  toolName: string
  className?: string
}) {
  const { favorites, toggleFavorite } = useFavorites()
  const active = favorites.includes(toolId)

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`Favorite ${toolName}`}
      title={active ? "Remove from favorites" : "Add to favorites"}
      onClick={() => toggleFavorite(toolId)}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
    >
      <Star
        className={cn("size-5", active && "fill-warning text-warning")}
        aria-hidden
      />
    </button>
  )
}
