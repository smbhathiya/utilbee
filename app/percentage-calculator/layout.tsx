import { ToolPage } from "@/components/tool/tool-page"
import { getToolMetadata } from "@/lib/seo"

const TOOL_ID = "percentage-calculator"

export const metadata = getToolMetadata(TOOL_ID)

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ToolPage toolId={TOOL_ID}>{children}</ToolPage>
}
