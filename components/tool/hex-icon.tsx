import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export function HexIcon({
  icon: Icon,
  toneClass,
  size = "md",
  className,
}: {
  icon: LucideIcon
  toneClass?: string
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid hex-cell shrink-0 place-items-center",
        size === "sm" && "w-7 [&_svg]:size-3.5",
        size === "md" && "w-10 [&_svg]:size-5",
        size === "lg" && "w-14 [&_svg]:size-6",
        toneClass,
        className
      )}
    >
      <Icon />
    </span>
  )
}
