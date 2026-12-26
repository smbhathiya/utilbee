import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

import { SITE_CONFIG } from "@/lib/seo"

export const alt = "UtilBEE, small tools for everyday jobs"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function Image() {
  const icon = await readFile(join(process.cwd(), "public/icon-512.png"))

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 72,
        padding: "0 96px",
        backgroundColor: "#e11d48",
        color: "#ffffff",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`data:image/png;base64,${icon.toString("base64")}`}
        alt=""
        width={360}
        height={360}
      />
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ fontSize: 104, letterSpacing: "-0.03em" }}>
          {SITE_CONFIG.name}
        </div>
        <div style={{ fontSize: 42, lineHeight: 1.35, marginTop: 12 }}>
          Small tools for PDFs, images, codes and calculations. Your files stay
          on your device.
        </div>
      </div>
    </div>,
    size
  )
}
