"use client"

import { useEffect, useId, useState } from "react"

import { ClientOnly } from "@/components/tool/client-only"
import { CopyButton, Field, Panel, Segmented } from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { parseTimestamp, relativeTime } from "@/lib/timestamp"

const pad = (n: number, length = 2) => String(n).padStart(length, "0")

/** The value a date and time field expects, in local time or UTC. */
function toField(date: Date, utc: boolean) {
  const local = utc
    ? date
    : new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 19)
}

function CopyRows({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <dl className="divide-y">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center gap-3 py-1">
          <div className="min-w-0 flex-1 @md:flex @md:items-center @md:justify-between @md:gap-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-medium wrap-anywhere tabular-nums @md:text-right">
              {value}
            </dd>
          </div>
          <CopyButton
            iconOnly
            variant="ghost"
            text={value}
            label={`Copy ${label}`}
          />
        </div>
      ))}
    </dl>
  )
}

function Converter() {
  const stampId = useId()
  const dateId = useId()
  const [now, setNow] = useState(() => Date.now())
  const [stamp, setStamp] = useState(() => String(Math.floor(now / 1000)))
  const [zone, setZone] = useState<"local" | "utc">("local")
  const [field, setField] = useState(() => toField(new Date(now), false))

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const parsed = parseTimestamp(stamp)
  const picked = field ? new Date(zone === "utc" ? `${field}Z` : field) : null
  const pickedTime = picked?.getTime() ?? NaN
  const zoneName = Intl.DateTimeFormat().resolvedOptions().timeZone
  const options: Intl.DateTimeFormatOptions = {
    dateStyle: "full",
    timeStyle: "medium",
  }

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-2">
      <Panel title="Timestamp to date">
        <Field
          label="Unix timestamp"
          htmlFor={stampId}
          error={
            stamp.trim() && !parsed
              ? "Enter a whole number, such as 1700000000."
              : null
          }
          hint={parsed ? `Read as ${parsed.unit}.` : undefined}
        >
          <div className="flex gap-2">
            <Input
              id={stampId}
              inputMode="numeric"
              value={stamp}
              maxLength={24}
              onChange={(e) => setStamp(e.target.value)}
              className="font-mono"
            />
            <Button
              variant="outline"
              onClick={() => setStamp(String(Math.floor(Date.now() / 1000)))}
            >
              Now
            </Button>
          </div>
        </Field>
        {parsed && (
          <div className="mt-4 border-t pt-2">
            <CopyRows
              rows={[
                [
                  `Your time (${zoneName})`,
                  parsed.date.toLocaleString("en-US", options),
                ],
                [
                  "UTC",
                  parsed.date.toLocaleString("en-US", {
                    ...options,
                    timeZone: "UTC",
                  }),
                ],
                ["ISO 8601", parsed.date.toISOString()],
                ["Compared to now", relativeTime(parsed.date, now)],
              ]}
            />
          </div>
        )}
      </Panel>

      <Panel title="Date to timestamp">
        <Field
          label="Date and time"
          htmlFor={dateId}
          aside={
            <Segmented
              size="sm"
              label="Time zone"
              value={zone}
              options={[
                { value: "local", label: "Your time" },
                { value: "utc", label: "UTC" },
              ]}
              onChange={setZone}
            />
          }
        >
          <Input
            id={dateId}
            type="datetime-local"
            step={1}
            max="9999-12-31T23:59:59"
            value={field}
            onChange={(e) => setField(e.target.value)}
          />
        </Field>
        {!Number.isNaN(pickedTime) && picked && (
          <div className="mt-4 border-t pt-2">
            <CopyRows
              rows={[
                ["Seconds", String(Math.floor(pickedTime / 1000))],
                ["Milliseconds", String(pickedTime)],
                ["ISO 8601", picked.toISOString()],
              ]}
            />
          </div>
        )}
      </Panel>

      <p className="text-sm text-muted-foreground @3xl:col-span-2">
        Current timestamp:{" "}
        <span className="font-mono text-foreground tabular-nums">
          {pad(Math.floor(now / 1000), 10)}
        </span>
      </p>
    </div>
  )
}

export default function TimestampConverter() {
  return (
    <ClientOnly>
      <Converter />
    </ClientOnly>
  )
}
