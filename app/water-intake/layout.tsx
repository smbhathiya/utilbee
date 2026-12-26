import { ToolPage } from "@/components/tool/tool-page"
import { getToolMetadata } from "@/lib/seo"

const TOOL_ID = "water-intake"

export const metadata = getToolMetadata(TOOL_ID)

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage toolId={TOOL_ID}>{children}</ToolPage>
}
