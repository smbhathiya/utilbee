import { useEffect, useState } from "react"

import { isPdfFile } from "@/lib/files"
import { errorText, PdfPreview, runPdfJob } from "@/lib/pdf"

export interface OpenPdf {
  file: File
  pageCount: number
  preview: PdfPreview
}

/** Opens one PDF for a tool, and closes it when it is no longer needed. */
export function usePdfFile() {
  const [pdf, setPdf] = useState<OpenPdf | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => pdf?.preview.close(), [pdf])

  return {
    pdf,
    reading,
    error,
    setError,
    async choose([file]: File[]) {
      setError(null)
      if (!isPdfFile(file)) {
        setError("Choose a PDF file.")
        return
      }
      setReading(true)
      try {
        const pageCount = await runPdfJob({ type: "count", file })
        setPdf({ file, pageCount, preview: new PdfPreview(file) })
      } catch (err) {
        setError(errorText(err))
      } finally {
        setReading(false)
      }
    },
    reset() {
      setPdf(null)
      setError(null)
    },
  }
}
