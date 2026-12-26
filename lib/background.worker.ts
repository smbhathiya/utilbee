import * as ort from "onnxruntime-web/wasm"

import type { BackgroundReply } from "@/lib/background"

// The model finds the main subject of a photo. It is downloaded once from a
// fixed version, then kept in the browser's cache. Photos never leave the
// device: only the model file travels, and only towards the visitor.
const MODEL_URL =
  "https://huggingface.co/onnx-community/ormbg-ONNX/resolve/034e2d884afbab897e10e78fc5bb566b29533fd6/onnx/model_quantized.onnx"
const MODEL_BYTES = 44_315_205
const CACHE = "utilbee-models"
const SIZE = 1024

ort.env.wasm.numThreads = 1 // more would need special server headers

const send = (reply: BackgroundReply, transfer: Transferable[] = []) =>
  self.postMessage(reply, { transfer })

async function loadModel(): Promise<Uint8Array> {
  const cache = await caches.open(CACHE).catch(() => null)
  const saved = await cache?.match(MODEL_URL)
  if (saved) return new Uint8Array(await saved.arrayBuffer())

  const response = await fetch(MODEL_URL)
  if (!response.ok || !response.body) throw new Error("download")
  const bytes = new Uint8Array(MODEL_BYTES)
  let received = 0
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (received + value.length > MODEL_BYTES) throw new Error("download")
    bytes.set(value, received)
    received += value.length
    send({ type: "progress", value: received / MODEL_BYTES })
  }
  if (received !== MODEL_BYTES) throw new Error("download")
  // Without room to store it, it is simply downloaded again next time.
  await cache?.put(MODEL_URL, new Response(bytes)).catch(() => {})
  return bytes
}

let session: Promise<ort.InferenceSession> | null = null

self.onmessage = async (e: MessageEvent<Uint8ClampedArray>) => {
  try {
    session ??= loadModel()
      .catch(() => {
        throw new Error("download")
      })
      .then((model) => ort.InferenceSession.create(model))
    const model = await session
    send({ type: "working" })

    const pixels = e.data
    const count = SIZE * SIZE
    const input = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      input[i] = pixels[i * 4] / 255
      input[i + count] = pixels[i * 4 + 1] / 255
      input[i + count * 2] = pixels[i * 4 + 2] / 255
    }
    const output = await model.run({
      [model.inputNames[0]]: new ort.Tensor("float32", input, [
        1,
        3,
        SIZE,
        SIZE,
      ]),
    })
    const alpha = output[model.outputNames[0]].data as Float32Array
    const mask = new Uint8ClampedArray(count * 4)
    for (let i = 0; i < count; i++) mask[i * 4 + 3] = alpha[i] * 255
    send({ type: "done", mask }, [mask.buffer])
  } catch (err) {
    console.warn(err)
    session = null
    const download = err instanceof Error && err.message === "download"
    send({
      type: "error",
      message: download
        ? "The download did not finish. Check your connection, then try again."
        : "The background could not be removed. Your device may be low on memory.",
    })
  }
}
