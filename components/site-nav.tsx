"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { DropdownMenu } from "radix-ui"

import { HexIcon } from "@/components/tool/hex-icon"
import { useFavorites } from "@/hooks/use-favorites"
import {
  ALL_TOOLS,
  CATEGORY_IDS,
  TOOL_CATEGORIES,
  type ToolItem,
} from "@/lib/tools-registry"
import { cn } from "@/lib/utils"

/** Tools grouped for the menus: favorites first, then each category. */
function useToolGroups() {
  const { favorites } = useFavorites()
  return [
    {
      id: "favorites",
      label: "Favorites",
      tools: ALL_TOOLS.filter((tool) => favorites.includes(tool.id)),
    },
    ...CATEGORY_IDS.map((id) => ({
      id,
      label: TOOL_CATEGORIES[id].label,
      tools: ALL_TOOLS.filter((tool) => tool.category === id),
    })),
  ].filter((group) => group.tools.length > 0)
}

const toneOf = (tool: ToolItem) => TOOL_CATEGORIES[tool.category].toneClass

/** Desktop: one dropdown for each category. */
export function CategoryMenus() {
  const pathname = usePathname()
  const groups = useToolGroups()

  return (
    <nav aria-label="Tools" className="flex items-center gap-1">
      {groups.map((group) => {
        const current =
          group.id !== "favorites" &&
          group.tools.some((tool) => tool.href === pathname)
        return (
          <DropdownMenu.Root key={group.id} modal={false}>
            <DropdownMenu.Trigger
              className={cn(
                "group flex h-10 items-center gap-1 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-muted data-[state=open]:text-foreground pointer-coarse:h-11",
                current && "text-brand hover:text-brand"
              )}
            >
              {group.label}
              <ChevronDown
                className="size-4 transition-transform group-data-[state=open]:rotate-180"
                aria-hidden
              />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="start"
                sideOffset={8}
                collisionPadding={16}
                className={cn(
                  "z-40 grid max-h-(--radix-dropdown-menu-content-available-height) gap-1 overflow-y-auto rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl",
                  group.tools.length > 3 ? "w-[40rem] grid-cols-2" : "w-80"
                )}
              >
                {group.tools.map((tool) => (
                  <DropdownMenu.Item key={tool.id} asChild>
                    <Link
                      href={tool.href}
                      aria-current={tool.href === pathname ? "page" : undefined}
                      className="flex items-start gap-3 rounded-lg p-2.5 outline-none aria-[current]:bg-muted data-highlighted:bg-muted"
                    >
                      <HexIcon icon={tool.icon} toneClass={toneOf(tool)} />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          {tool.name}
                        </span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">
                          {tool.description}
                        </span>
                      </span>
                    </Link>
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )
      })}
    </nav>
  )
}

/** Phone and tablet: every tool on one page-wide sheet. */
export function ToolSheet({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname()
  const groups = useToolGroups()

  return (
    <nav aria-label="Tools" className="space-y-6">
      {groups.map((group) => (
        <section key={group.id} aria-label={group.label}>
          <h2 className="text-sm font-medium text-muted-foreground">
            {group.label}
          </h2>
          <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {group.tools.map((tool) => (
              <li key={tool.id} className="min-w-0">
                <Link
                  href={tool.href}
                  onClick={onNavigate}
                  aria-current={tool.href === pathname ? "page" : undefined}
                  className="flex h-full min-h-14 items-center gap-2.5 rounded-lg border bg-card p-2 text-sm font-medium outline-none hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current]:border-primary"
                >
                  <HexIcon
                    icon={tool.icon}
                    toneClass={toneOf(tool)}
                    size="sm"
                  />
                  <span className="min-w-0 leading-tight">{tool.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  )
}
