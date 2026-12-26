"use client"

import { Download, Loader2, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { downloadBlob, formatBytes } from "@/lib/files"
import { cn } from "@/lib/utils"

/** Small icon button with a required spoken label. */
export function IconAction({
  icon: Icon,
  label,
  className,
  ...props
}: { icon: LucideIcon; label: string } & Omit<
  React.ComponentProps<typeof Button>,
  "children"
>) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      {...props}
      className={cn("text-muted-foreground", className)}
    >
      <Icon />
    </Button>
  )
}

/** Primary button that shows progress while its job runs. */
export function RunButton({
  busy,
  busyLabel,
  icon: Icon,
  children,
  className,
  ...props
}: {
  busy: boolean
  busyLabel: string
  icon: LucideIcon
} & React.ComponentProps<typeof Button>) {
  return (
    <Button
      size="lg"
      {...props}
      disabled={busy || props.disabled}
      aria-busy={busy}
      className={cn("w-full", className)}
    >
      {busy ? <Loader2 className="animate-spin" /> : <Icon />}
      {busy ? busyLabel : children}
    </Button>
  )
}

export function DownloadButton({
  blob,
  filename,
  label = "Download PDF",
  className,
}: {
  blob: Blob
  filename: string
  label?: string
  className?: string
}) {
  return (
    <Button
      size="lg"
      onClick={() => downloadBlob(blob, filename)}
      className={cn("w-full", className)}
    >
      <Download /> {label} ({formatBytes(blob.size)})
    </Button>
  )
}

export const sortableRow =
  "data-dragging:opacity-40 data-over:border-primary data-over:bg-primary/5"
