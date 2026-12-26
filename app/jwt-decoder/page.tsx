"use client"

import { useEffect, useMemo, useState } from "react"
import { KeyRound } from "lucide-react"

import {
  CopyButton,
  EmptyState,
  Notice,
  Panel,
  StatList,
} from "@/components/tool/controls"
import { JsonText } from "@/components/tool/json-view"
import { TextPane } from "@/components/tool/text-pane"
import { decodeJwt } from "@/lib/jwt"
import { relativeTime } from "@/lib/timestamp"

const DATES = [
  ["iat", "Issued"],
  ["nbf", "Valid from"],
  ["exp", "Expires"],
] as const

function TokenStatus({ payload }: { payload: Record<string, unknown> }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const dates = DATES.flatMap(([key, label]) => {
    const value = payload[key]
    if (typeof value !== "number") return []
    const date = new Date(value * 1000)
    return Number.isNaN(date.getTime()) ? [] : [{ key, label, date }]
  })
  const expires = dates.find((d) => d.key === "exp")?.date
  const starts = dates.find((d) => d.key === "nbf")?.date

  return (
    <div className="space-y-4">
      {expires && expires.getTime() <= now ? (
        <Notice tone="error">
          This token expired {relativeTime(expires, now)}.
        </Notice>
      ) : starts && starts.getTime() > now ? (
        <Notice tone="info">
          This token starts to work {relativeTime(starts, now)}.
        </Notice>
      ) : expires ? (
        <Notice tone="success">
          Not expired. It runs out {relativeTime(expires, now)}.
        </Notice>
      ) : (
        <Notice tone="info">This token has no expiry date.</Notice>
      )}
      {dates.length > 0 && (
        <StatList
          items={dates.map(({ label, date }) => ({
            label,
            value: date.toLocaleString("en-US", {
              dateStyle: "medium",
              timeStyle: "medium",
            }),
          }))}
        />
      )}
    </div>
  )
}

export default function JwtDecoder() {
  const [text, setText] = useState("")
  const { token, error } = useMemo(() => {
    if (!text.trim()) return { token: null, error: null }
    try {
      return { token: decodeJwt(text), error: null }
    } catch (err) {
      return { token: null, error: (err as Error).message }
    }
  }, [text])

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-2">
      <div className="space-y-4">
        <TextPane
          mono
          label="Token"
          value={text}
          onChange={setText}
          error={error}
          placeholder="eyJhbGciOi…"
          className="break-all"
        />
        <p className="text-sm text-muted-foreground">
          The token stays on your device. This shows what is inside, but does
          not check the signature, so it does not prove the token is genuine.
        </p>
      </div>
      {token ? (
        <div className="min-w-0 space-y-6">
          <Panel>
            <TokenStatus payload={token.payload} />
          </Panel>
          {(["payload", "header"] as const).map((part) => {
            const json = JSON.stringify(token[part], null, 2)
            return (
              <Panel
                key={part}
                title={part === "payload" ? "Contents" : "Header"}
                action={<CopyButton size="sm" text={json} />}
              >
                <div className="overflow-x-auto">
                  <JsonText text={json} />
                </div>
              </Panel>
            )
          })}
        </div>
      ) : (
        <EmptyState icon={KeyRound} className="@3xl:mt-13 @3xl:min-h-72">
          Paste a token to see its contents and when it expires.
        </EmptyState>
      )}
    </div>
  )
}
