import {
  canvasToBlob,
  createCanvas,
  freeCanvas,
  imageSize,
  loadImageFile,
} from "@/lib/image"

export const OCR_LANGUAGES = [
  { value: "eng", label: "English" },
  { value: "ara", label: "Arabic" },
  { value: "chi_sim", label: "Chinese (simplified)" },
  { value: "fra", label: "French" },
  { value: "deu", label: "German" },
  { value: "hin", label: "Hindi" },
  { value: "ita", label: "Italian" },
  { value: "jpn", label: "Japanese" },
  { value: "por", label: "Portuguese" },
  { value: "rus", label: "Russian" },
  { value: "sin", label: "Sinhala" },
  { value: "spa", label: "Spanish" },
  { value: "tam", label: "Tamil" },
] as const

export type OcrLanguage = (typeof OCR_LANGUAGES)[number]["value"]

/** An upright gray copy at a size that small print stays readable in. */
async function prepare(file: File) {
  const img = await loadImageFile(file)
  const size = imageSize(img)
  const longest = Math.max(size.width, size.height)
  const scale = longest < 1200 ? 2 : Math.min(1, 3500 / longest)
  const { canvas, ctx } = createCanvas(
    Math.max(1, Math.round(size.width * scale)),
    Math.max(1, Math.round(size.height * scale))
  )
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.filter = "grayscale(1)"
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await canvasToBlob(canvas, "image/png")
  freeCanvas(canvas)
  return blob
}

/**
 * Reads the text in images, one after another. The recognizer is downloaded
 * on first use and removed from memory when the job ends.
 */
export async function readText(
  files: File[],
  language: OcrLanguage,
  signal: AbortSignal,
  onProgress: (progress: { file: number; share: number }) => void
): Promise<{ name: string; text: string; failed: boolean }[]> {
  const { createWorker } = await import("tesseract.js")
  let current = 0
  // A failed download is reported through errorHandler, not the promise.
  let fail: (err: Error) => void = () => {}
  const failure = new Promise<never>((_, reject) => {
    fail = reject
  })
  failure.catch(() => {})
  let ready = false
  const starting = createWorker(language, 1, {
    logger: ({ status, progress }) => {
      if (status === "recognizing text") {
        onProgress({ file: current, share: progress })
      }
    },
    errorHandler: () => {
      if (!ready) fail(new Error("download"))
    },
  })
  starting.catch(() => {})

  let worker: Awaited<typeof starting>
  try {
    worker = await Promise.race([starting, failure])
    ready = true
  } catch {
    throw new Error(
      "The text reader could not be downloaded. Check your connection, then try again."
    )
  }

  try {
    const results = []
    for (const [i, file] of files.entries()) {
      if (signal.aborted) break
      current = i
      onProgress({ file: i, share: 0 })
      try {
        const { data } = await worker.recognize(await prepare(file))
        results.push({ name: file.name, text: data.text.trim(), failed: false })
      } catch (err) {
        console.warn(err)
        results.push({ name: file.name, text: "", failed: true })
      }
    }
    return results
  } finally {
    await worker.terminate()
  }
}
