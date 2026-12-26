/** Finds and removes hidden data in photos without touching the picture. */

export interface Finding {
  label: string
  value: string
  /** Can point to a person or a place. */
  personal: boolean
}

export interface PhotoReport {
  findings: Finding[]
  clean: Blob
}

type TagValue = string | number[]
type Tags = Map<number, TagValue>

const ascii = (bytes: Uint8Array) => {
  let text = ""
  for (const byte of bytes) text += String.fromCharCode(byte)
  return text
}
const startsWith = (bytes: Uint8Array, text: string) =>
  ascii(bytes.subarray(0, text.length)) === text

/* EXIF */

const TYPE_SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8]

function readTags(view: DataView, offset: number, little: boolean): Tags {
  const tags: Tags = new Map()
  if (offset < 8 || offset + 2 > view.byteLength) return tags
  const count = view.getUint16(offset, little)
  for (let i = 0; i < count; i++) {
    const entry = offset + 2 + i * 12
    if (entry + 12 > view.byteLength) break
    const type = view.getUint16(entry + 2, little)
    const length = view.getUint32(entry + 4, little)
    const size = (TYPE_SIZE[type] ?? 0) * length
    if (!size || size > view.byteLength) continue
    const at = size > 4 ? view.getUint32(entry + 8, little) : entry + 8
    if (at + size > view.byteLength) continue

    const tag = view.getUint16(entry, little)
    if (type === 2 || type === 7 || type === 1) {
      const bytes = new Uint8Array(view.buffer, view.byteOffset + at, size)
      if (type === 2) {
        tags.set(tag, new TextDecoder().decode(bytes).split("\0")[0])
      } else tags.set(tag, Array.from(bytes))
      continue
    }
    const values: number[] = []
    for (let n = 0; n < Math.min(length, 16); n++) {
      const p = at + n * TYPE_SIZE[type]
      if (type === 3) values.push(view.getUint16(p, little))
      else if (type === 4) values.push(view.getUint32(p, little))
      else if (type === 9) values.push(view.getInt32(p, little))
      else if (type === 5) {
        values.push(
          view.getUint32(p, little) / (view.getUint32(p + 4, little) || 1)
        )
      } else if (type === 10) {
        values.push(
          view.getInt32(p, little) / (view.getInt32(p + 4, little) || 1)
        )
      }
    }
    if (values.length) tags.set(tag, values)
  }
  return tags
}

const text = (value: TagValue | undefined) =>
  typeof value === "string" ? value.trim() : ""
const num = (value: TagValue | undefined) =>
  Array.isArray(value) ? value[0] : undefined

/** Windows stores its photo comments as UTF-16. */
const wide = (value: TagValue | undefined) =>
  Array.isArray(value)
    ? new TextDecoder("utf-16le")
        .decode(new Uint8Array(value))
        .replace(/\0+$/, "")
        .trim()
    : ""

function coordinate(value: TagValue | undefined, ref: string) {
  if (!Array.isArray(value) || value.length < 3) return null
  const degrees = value[0] + value[1] / 60 + value[2] / 3600
  if (!Number.isFinite(degrees)) return null
  return `${degrees.toFixed(5)}° ${ref}`
}

function readExif(tiff: Uint8Array) {
  const findings: Finding[] = []
  const add = (label: string, value: string, personal = false) => {
    if (value) findings.push({ label, value: value.slice(0, 200), personal })
  }
  const nothing = { findings, orientation: 1 }
  if (tiff.length < 14) return nothing
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength)
  const little = view.getUint16(0) === 0x4949
  if (view.getUint16(2, little) !== 42) return nothing

  const main = readTags(view, view.getUint32(4, little), little)
  const exif = readTags(view, num(main.get(0x8769)) ?? 0, little)
  const gps = readTags(view, num(main.get(0x8825)) ?? 0, little)

  const latitude = coordinate(gps.get(2), text(gps.get(1)) || "N")
  const longitude = coordinate(gps.get(4), text(gps.get(3)) || "E")
  if (latitude && longitude) add("Location", `${latitude}, ${longitude}`, true)
  else if (gps.size > 1) add("Location", "GPS details", true)
  const altitude = num(gps.get(6))
  if (altitude) add("Altitude", `${Math.round(altitude)} m`, true)

  add("Taken on", text(exif.get(0x9003)) || text(main.get(0x0132)), true)
  const make = text(main.get(0x010f))
  const model = text(main.get(0x0110))
  add("Camera", model.startsWith(make) ? model : `${make} ${model}`.trim())
  add("Lens", text(exif.get(0xa434)))
  const settings = [
    num(exif.get(0x829d)) && `f/${+num(exif.get(0x829d))!.toFixed(1)}`,
    num(exif.get(0x8827)) && `ISO ${num(exif.get(0x8827))}`,
    num(exif.get(0x920a)) && `${Math.round(num(exif.get(0x920a))!)} mm`,
  ].filter(Boolean)
  add("Camera settings", settings.join(", "))
  add("Camera serial number", text(exif.get(0xa431)), true)
  add("Lens serial number", text(exif.get(0xa435)), true)
  add("Owner", text(exif.get(0xa430)), true)
  add("Author", text(main.get(0x013b)) || wide(main.get(0x9c9d)), true)
  add("Copyright", text(main.get(0x8298)), true)
  add("Title", text(main.get(0x010e)) || wide(main.get(0x9c9b)))
  add("Comment", wide(main.get(0x9c9c)), true)
  add("Software", text(main.get(0x0131)))
  add("Unique photo ID", text(exif.get(0xa420)), true)

  const orientation = num(main.get(0x0112)) ?? 1
  if (!findings.length && main.size > (main.has(0x0112) ? 1 : 0)) {
    add("Camera data", `${main.size + exif.size} technical values`)
  }
  return {
    findings,
    orientation: orientation >= 1 && orientation <= 8 ? orientation : 1,
  }
}

/** The one value worth keeping: which way is up. */
function orientationTiff(orientation: number) {
  return new Uint8Array([
    0x4d,
    0x4d,
    0,
    42,
    0,
    0,
    0,
    8,
    0,
    1,
    0x01,
    0x12,
    0,
    3,
    0,
    0,
    0,
    1,
    0,
    orientation,
    0,
    0,
    0,
    0,
    0,
    0,
  ])
}

const xmpFinding = (bytes: Uint8Array): Finding => {
  const located = /GPSLatitude/.test(ascii(bytes))
  return {
    label: "Editing details (XMP)",
    value: located ? "Includes a location" : `${bytes.length} bytes`,
    personal: true,
  }
}

const damaged = () =>
  new Error("This photo could not be read. The file may be damaged.")

/* JPEG */

const XMP = "http://ns.adobe.com/"

function readJpeg(bytes: Uint8Array): PhotoReport {
  const findings: Finding[] = []
  const kept: Uint8Array[] = [bytes.subarray(0, 2)]
  let orientation = 1
  let offset = 2
  let ended = false

  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) throw damaged()
    const marker = bytes[offset + 1]
    if (marker === 0xff) {
      offset++ // padding between sections
      continue
    }
    if (marker === 0xd9) break
    const end = offset + 2 + ((bytes[offset + 2] << 8) | bytes[offset + 3])
    if (end > bytes.length) throw damaged()
    const section = bytes.subarray(offset, end)
    const body = bytes.subarray(offset + 4, end)
    offset = end

    if (marker === 0xe1 && startsWith(body, "Exif\0")) {
      const exif = readExif(body.slice(6))
      findings.push(...exif.findings)
      if (exif.orientation !== 1) orientation = exif.orientation
    } else if (marker === 0xe1 && startsWith(body, XMP)) {
      findings.push(xmpFinding(body))
    } else if (marker === 0xed) {
      findings.push({
        label: "Photo captions (IPTC)",
        value: `${body.length} bytes`,
        personal: true,
      })
    } else if (marker === 0xfe) {
      const value = new TextDecoder().decode(body).trim()
      if (value) {
        findings.push({
          label: "Comment",
          value: value.slice(0, 200),
          personal: true,
        })
      }
    } else if (marker === 0xeb) {
      findings.push({
        label: "Content credentials",
        value: `${body.length} bytes`,
        personal: true,
      })
    } else if (
      marker < 0xe0 ||
      marker > 0xef ||
      (marker === 0xe0 && startsWith(body, "JFIF")) ||
      (marker === 0xe2 && startsWith(body, "ICC_PROFILE")) || // true colors
      (marker === 0xee && startsWith(body, "Adobe"))
    ) {
      kept.push(section)
    }

    if (marker === 0xda) {
      // Picture data runs until the next real marker.
      const start = offset
      while (offset + 1 < bytes.length) {
        if (bytes[offset] === 0xff) {
          const next = bytes[offset + 1]
          if (next !== 0 && next !== 0xff && !(next >= 0xd0 && next <= 0xd7)) {
            break
          }
        }
        offset++
      }
      kept.push(bytes.subarray(start, offset))
      ended = true
    }
  }
  if (!ended) throw damaged()

  const extra = bytes.length - (offset + 2)
  if (extra > 64) {
    findings.push({
      label: "Extra data after the picture",
      value: "For example a motion clip or preview",
      personal: true,
    })
  }
  if (orientation !== 1) {
    const tiff = orientationTiff(orientation)
    const length = tiff.length + 8
    const section = new Uint8Array(length + 2)
    section.set([0xff, 0xe1, length >> 8, length & 255])
    section.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4) // "Exif"
    section.set(tiff, 10)
    kept.splice(1, 0, section)
  }
  kept.push(new Uint8Array([0xff, 0xd9]))
  return {
    findings,
    clean: new Blob(kept as BlobPart[], { type: "image/jpeg" }),
  }
}

/* PNG */

// Everything else that is optional is dropped.
const PNG_KEEP = new Set(
  "tRNS gAMA cHRM sRGB iCCP cICP mDCV cLLI sBIT bKGD pHYs acTL fcTL fdAT".split(
    " "
  )
)

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type: string, data: Uint8Array) {
  const chunk = new Uint8Array(data.length + 12)
  const view = new DataView(chunk.buffer)
  view.setUint32(0, data.length)
  for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i)
  chunk.set(data, 8)
  view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)))
  return chunk
}

function readPng(bytes: Uint8Array): PhotoReport {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const findings: Finding[] = []
  const kept: Uint8Array[] = [bytes.subarray(0, 8)]
  let offset = 8
  let ended = false

  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset)
    const end = offset + 12 + length
    if (end > bytes.length) throw damaged()
    const type = ascii(bytes.subarray(offset + 4, offset + 8))
    const data = bytes.subarray(offset + 8, offset + 8 + length)
    const chunk = bytes.subarray(offset, end)
    offset = end

    if (type === "eXIf") {
      const exif = readExif(data.slice())
      findings.push(...exif.findings)
      if (exif.orientation !== 1) {
        kept.push(pngChunk("eXIf", orientationTiff(exif.orientation)))
      }
    } else if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
      const split = data.indexOf(0)
      const name = ascii(data.subarray(0, Math.max(0, split)))
      if (name.startsWith("XML:com.adobe")) findings.push(xmpFinding(data))
      else {
        findings.push({
          label: name || "Text note",
          value:
            type === "tEXt"
              ? new TextDecoder().decode(data.subarray(split + 1, split + 200))
              : `${data.length} bytes`,
          personal: true,
        })
      }
    } else if (type === "tIME" && data.length >= 7) {
      const date = [(data[0] << 8) | data[1], data[2], data[3]]
      findings.push({
        label: "Changed on",
        value: date.map((n) => String(n).padStart(2, "0")).join("-"),
        personal: true,
      })
    } else if (type === "caBX") {
      findings.push({
        label: "Content credentials",
        value: `${data.length} bytes`,
        personal: true,
      })
    } else if (/^[A-Z]/.test(type) || PNG_KEEP.has(type)) {
      kept.push(chunk)
    }
    if (type === "IEND") {
      ended = true
      break
    }
  }
  if (!ended) throw damaged()
  return {
    findings,
    clean: new Blob(kept as BlobPart[], { type: "image/png" }),
  }
}

/* WebP */

function webpChunk(type: string, data: Uint8Array) {
  const chunk = new Uint8Array(8 + data.length + (data.length % 2))
  for (let i = 0; i < 4; i++) chunk[i] = type.charCodeAt(i)
  new DataView(chunk.buffer).setUint32(4, data.length, true)
  chunk.set(data, 8)
  return chunk
}

function readWebp(bytes: Uint8Array): PhotoReport {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const findings: Finding[] = []
  const kept: Uint8Array[] = []
  let header: Uint8Array | null = null
  let orientation = 1

  for (let offset = 12; offset + 8 <= bytes.length;) {
    const type = ascii(bytes.subarray(offset, offset + 4))
    const length = view.getUint32(offset + 4, true)
    const end = offset + 8 + length
    if (end > bytes.length) throw damaged()
    const data = bytes.subarray(offset + 8, end)
    if (type === "EXIF") {
      const tiff = startsWith(data, "Exif\0") ? data.slice(6) : data.slice()
      const exif = readExif(tiff)
      findings.push(...exif.findings)
      orientation = exif.orientation
    } else if (type === "XMP ") {
      findings.push(xmpFinding(data))
    } else {
      const chunk = webpChunk(type, data)
      if (type === "VP8X") header = chunk
      kept.push(chunk)
    }
    offset = end + (length % 2)
  }
  if (!kept.length) throw damaged()

  if (header) header[8] &= ~0b1100 // no EXIF and no XMP any more
  if (header && orientation !== 1) {
    header[8] |= 0b1000
    kept.push(webpChunk("EXIF", orientationTiff(orientation)))
  }
  const riff = new Uint8Array(12)
  riff.set(bytes.subarray(0, 12))
  new DataView(riff.buffer).setUint32(
    4,
    kept.reduce((sum, chunk) => sum + chunk.length, 4),
    true
  )
  return {
    findings,
    clean: new Blob([riff, ...kept] as BlobPart[], { type: "image/webp" }),
  }
}

export async function inspectPhoto(file: Blob): Promise<PhotoReport> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return readJpeg(bytes)
  if (bytes[0] === 0x89 && startsWith(bytes.subarray(1), "PNG")) {
    return readPng(bytes)
  }
  if (startsWith(bytes, "RIFF") && startsWith(bytes.subarray(8), "WEBP")) {
    return readWebp(bytes)
  }
  if (startsWith(bytes.subarray(4), "ftyp")) {
    throw new Error(
      "HEIC and AVIF photos cannot be cleaned here. Save it as JPG first."
    )
  }
  throw new Error("Only JPG, PNG and WebP photos can be cleaned.")
}
