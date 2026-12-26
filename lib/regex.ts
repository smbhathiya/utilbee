export interface RegexRequest {
  pattern: string
  flags: string
  text: string
  replacement: string
}

export interface RegexMatch {
  index: number
  text: string
  groups: { name: string; value: string | null }[]
}

export interface RegexReply {
  matches: RegexMatch[]
  more: boolean
  replaced: string
}

/**
 * Runs a pattern in a worker. Some patterns never finish, and only a worker
 * can be stopped without freezing the page.
 */
export function runRegex(request: RegexRequest, signal: AbortSignal) {
  return new Promise<RegexReply>((resolve, reject) => {
    const worker = new Worker(new URL("./regex.worker.ts", import.meta.url), {
      type: "module",
    })
    let timer = 0
    const stop = () => {
      clearTimeout(timer)
      worker.terminate()
    }
    signal.addEventListener("abort", stop, { once: true })
    timer = window.setTimeout(() => {
      stop()
      reject(
        new Error(
          "This pattern takes too long. Nested repeats such as (a+)+ often cause this."
        )
      )
    }, 3000)
    worker.onmessage = ({ data }: MessageEvent<RegexReply>) => {
      stop()
      resolve(data)
    }
    worker.onerror = (e) => {
      stop()
      reject(new Error(e.message || "The pattern could not be run."))
    }
    worker.postMessage(request)
  })
}
