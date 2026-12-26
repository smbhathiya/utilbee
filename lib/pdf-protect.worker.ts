import { PDFDocument } from "@cantoo/pdf-lib"

import type { PdfJob, PdfReply } from "@/lib/pdf"

// A separate worker because encryption needs a different, larger library.

async function protect({
  file,
  password,
  permissions,
}: Extract<PdfJob, { type: "protect" }>) {
  const pdf = await PDFDocument.load(await file.arrayBuffer(), {
    updateMetadata: false,
  })
  if (pdf.isEncrypted) throw new Error("encrypted")
  pdf.encrypt({
    algorithm: "AES-256",
    userPassword: password,
    // Limits only apply when the owner password is a different one.
    ownerPassword: crypto.randomUUID() + crypto.randomUUID(),
    permissions: {
      printing: permissions.printing ? "highResolution" : false,
      copying: permissions.copying,
      contentAccessibility: true, // screen readers always keep working
      modifying: permissions.editing,
      annotating: permissions.editing,
      fillingForms: permissions.editing,
      documentAssembly: permissions.editing,
    },
  })
  const bytes = await pdf.save()
  return new Blob([bytes as unknown as BlobPart], { type: "application/pdf" })
}

self.onmessage = async (e: MessageEvent<PdfJob>) => {
  const job = e.data
  if (job.type !== "protect") return
  let reply: PdfReply
  try {
    reply = { ok: true, result: await protect(job) }
  } catch (err) {
    console.warn(err)
    const message = err instanceof Error ? err.message : ""
    reply = {
      ok: false,
      message: /encrypt|password/i.test(message)
        ? `"${job.file.name}" already has a password.`
        : `"${job.file.name}" could not be read. The file may be damaged.`,
    }
  }
  self.postMessage(reply)
}
