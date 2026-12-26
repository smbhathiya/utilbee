import { FavoriteButton } from "@/components/tool/favorite-button"
import { HexIcon } from "@/components/tool/hex-icon"
import { getToolBreadcrumbJsonLd, getToolJsonLd } from "@/lib/seo"
import { getTool, TOOL_CATEGORIES } from "@/lib/tools-registry"

/** Shared frame for every tool: structured data, title and work area. */
export function ToolPage({
  toolId,
  children,
}: {
  toolId: string
  children: React.ReactNode
}) {
  const tool = getTool(toolId)
  const category = TOOL_CATEGORIES[tool.category]
  const structuredData = [
    getToolJsonLd(toolId),
    getToolBreadcrumbJsonLd(toolId),
  ].filter(Boolean)

  return (
    <>
      {structuredData.map((data, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}
      <header className="mb-6 flex items-start gap-3 sm:mb-8 sm:gap-4">
        <HexIcon
          icon={tool.icon}
          toneClass={category.toneClass}
          size="lg"
          className="max-sm:w-11 max-sm:[&_svg]:size-5"
        />
        <div className="min-w-0 flex-1 sm:pt-1">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
            {tool.name}
          </h1>
          <p className="mt-1 max-w-[65ch] text-muted-foreground">
            {tool.description}
          </p>
        </div>
        <FavoriteButton toolId={tool.id} toolName={tool.name} />
      </header>
      {/* Tools size their columns from this container, not the window. */}
      <div className="@container">{children}</div>
    </>
  )
}
