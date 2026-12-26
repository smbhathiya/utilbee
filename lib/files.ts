const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp|svg|ico|avif)$/i

export function formatBytes(bytes: number, decimals = 1) {
  if (!bytes || bytes < 0) return "0 B"
  const units = ["B", "KB", "MB", "GB"]
  const i = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024))
  )
  return `${parseFloat((bytes / 1024 ** i).toFixed(i === 0 ? 0 : decimals))} ${units[i]}`
}

export function isPdfFile(file: File) {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name)
}

export function isImageFile(file: File) {
  return file.type.startsWith("image/") || IMAGE_EXT.test(file.name)
}

export function baseName(name: string) {
  const dot = name.lastIndexOf(".")
  return dot > 0 ? name.slice(0, dot) : name
}

export function downloadUrl(url: string, filename: string) {
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  downloadUrl(url, filename)
  // Give the browser time to start the download before freeing the memory.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Makes names unique so files in one ZIP never overwrite each other. */
export function uniqueName(name: string, used: Set<string>) {
  let candidate = name
  const dot = name.lastIndexOf(".")
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ""
  for (let n = 2; used.has(candidate); n++) candidate = `${stem} (${n})${ext}`
  used.add(candidate)
  return candidate
}

export async function downloadZip(
  files: { name: string; blob: Blob }[],
  zipName: string
) {
  const { default: JSZip } = await import("jszip")
  const zip = new JSZip()
  const used = new Set<string>()
  for (const file of files) zip.file(uniqueName(file.name, used), file.blob)
  downloadBlob(await zip.generateAsync({ type: "blob" }), zipName)
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function createId() {
  return crypto.randomUUID()
}
