"use client"

import { useId, useRef, useState } from "react"
import { Download, QrCode } from "lucide-react"
import QRCode from "react-qr-code"

import {
  CopyButton,
  EmptyState,
  Field,
  Notice,
  Panel,
} from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { downloadBlob } from "@/lib/files"
import { svgToPng } from "@/lib/image"

// The most a QR code can hold at the lowest error correction level.
const MAX_BYTES = 2953

export default function QRGenerator() {
  const id = useId()
  const previewRef = useRef<HTMLDivElement>(null)
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)

  const value = text.trim()
  const bytes = new TextEncoder().encode(value).length
  const tooLong = bytes > MAX_BYTES
  const ready = value.length > 0 && !tooLong

  const download = async () => {
    const svg = previewRef.current?.querySelector("svg")
    if (!svg) return
    try {
      downloadBlob(await svgToPng(svg, 1024, 1024, 80), "qrcode.png")
      setError(null)
    } catch {
      setError("The PNG could not be created. Try a shorter text.")
    }
  }

  return (
    <div className="grid items-start gap-6 @2xl:grid-cols-2">
      <Panel>
        <Field
          label="Link or text"
          htmlFor={id}
          hint="Start links with https:// so phones open them. Shorter text scans more easily."
          error={
            tooLong ? "This is too long for a QR code. Shorten the text." : null
          }
        >
          <Textarea
            id={id}
            rows={4}
            placeholder="https://example.com"
            value={text}
            aria-invalid={tooLong || undefined}
            onChange={(e) => setText(e.target.value)}
            className="max-h-72 min-h-28"
          />
        </Field>
      </Panel>
      <Panel>
        {ready ? (
          // Always black on white: scanners need the contrast.
          <div
            ref={previewRef}
            className="mx-auto max-w-80 rounded-lg border bg-white p-6"
          >
            <QRCode value={value} level="L" className="block h-auto w-full" />
          </div>
        ) : (
          <EmptyState icon={QrCode} className="min-h-72">
            Your QR code appears here as you type.
          </EmptyState>
        )}
        <div className="mt-4 flex gap-2">
          <Button className="flex-1" disabled={!ready} onClick={download}>
            <Download /> Download PNG
          </Button>
          <CopyButton text={ready ? value : ""} label="Copy text" />
        </div>
        {error && (
          <div className="mt-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
      </Panel>
    </div>
  )
}
