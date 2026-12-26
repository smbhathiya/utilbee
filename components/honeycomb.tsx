import Link from "next/link"

import {
  ALL_TOOLS,
  matchesTool,
  TOOL_CATEGORIES,
  type ToolItem,
} from "@/lib/tools-registry"
import { cn } from "@/lib/utils"

/** Fills alternating rows of 8 and 7 cells, like real comb. */
function toRows(tools: ToolItem[]) {
  const rows: ToolItem[][] = []
  for (let i = 0; i < tools.length;) {
    const length = rows.length % 2 === 0 ? 8 : 7
    rows.push(tools.slice(i, i + length))
    i += length
  }
  return rows
}

const ROWS = toRows(ALL_TOOLS)

/** Every tool as one cell. Cells that don't match the search fade out.
 *  Hidden from assistive tech because the list below has the same links. */
export function Honeycomb({ query }: { query: string }) {
  return (
    <div aria-hidden className="pb-4">
      {ROWS.map((row, i) => (
        <div
          key={i}
          // Odd rows sit half a cell to the right.
          className={cn("-mb-[13px] flex gap-1.5", i % 2 === 1 && "ml-[32px]")}
        >
          {row.map((tool) => {
            const Icon = tool.icon
            return (
              <Link
                key={tool.id}
                href={tool.href}
                prefetch={false}
                tabIndex={-1}
                title={tool.name}
                className={cn(
                  "grid hex-cell w-[58px] place-items-center transition-[opacity,background-color,color] duration-200 hover:bg-(--tone) hover:text-card",
                  TOOL_CATEGORIES[tool.category].toneClass,
                  query && !matchesTool(tool, query) && "opacity-20"
                )}
              >
                <Icon className="size-5" />
              </Link>
            )
          })}
        </div>
      ))}
    </div>
  )
}
