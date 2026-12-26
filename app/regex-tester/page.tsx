"use client"

import { useEffect, useId, useMemo, useState } from "react"

import { CopyButton, Field, Notice, Panel } from "@/components/tool/controls"
import { TextPane } from "@/components/tool/text-pane"
import { Input } from "@/components/ui/input"
import { runRegex, type RegexMatch, type RegexReply } from "@/lib/regex"
import { cn } from "@/lib/utils"

const FLAGS = [
  { flag: "g", label: "Find all" },
  { flag: "i", label: "Ignore case" },
  { flag: "m", label: "^ and $ match each line" },
  { flag: "s", label: "Dot matches line breaks" },
  { flag: "u", label: "Unicode" },
]
const SHOWN = 100

/** The test text with every match marked. */
function Highlighted({
  text,
  matches,
}: {
  text: string
  matches: RegexMatch[]
}) {
  const parts: React.ReactNode[] = []
  let end = 0
  matches.forEach((match, i) => {
    parts.push(text.slice(end, match.index))
    end = match.index + match.text.length
    parts.push(
      <mark
        key={i}
        className={cn(
          "rounded-sm text-foreground",
          i % 2 ? "bg-sky-500/35" : "bg-amber-400/45",
          !match.text && "border-l-2 border-amber-600"
        )}
      >
        {match.text}
      </mark>
    )
  })
  parts.push(text.slice(end))
  return parts
}

export default function RegexTester() {
  const patternId = useId()
  const replaceId = useId()
  const [pattern, setPattern] = useState("(\\w+)@(\\w+\\.\\w+)")
  const [flags, setFlags] = useState("g")
  const [text, setText] = useState(
    "Write to ada@example.com or grace@example.org."
  )
  const [replacement, setReplacement] = useState("")
  const [result, setResult] = useState<
    (RegexReply & { source: string }) | null
  >(null)
  const [runError, setRunError] = useState<string | null>(null)

  const syntaxError = useMemo(() => {
    try {
      new RegExp(pattern, flags)
      return null
    } catch (err) {
      return (err as Error).message.replace(
        /^Invalid regular expression: (\/[^]*\/\w*: )?/,
        ""
      )
    }
  }, [pattern, flags])
  const ready = !!pattern && !syntaxError

  useEffect(() => {
    if (!ready) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      runRegex({ pattern, flags, text, replacement }, controller.signal).then(
        (reply) => {
          if (controller.signal.aborted) return
          setResult({ ...reply, source: text })
          setRunError(null)
        },
        (err: Error) => {
          if (controller.signal.aborted) return
          setResult(null)
          setRunError(err.message)
        }
      )
    }, 150)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [ready, pattern, flags, text, replacement])

  const shown = ready && !runError ? result : null
  const count = shown?.matches.length ?? 0

  return (
    <div className="space-y-6">
      <Panel>
        <Field
          label="Pattern"
          htmlFor={patternId}
          error={syntaxError}
          aside={<CopyButton size="sm" text={`/${pattern}/${flags}`} />}
        >
          <Input
            id={patternId}
            value={pattern}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-invalid={!!syntaxError || undefined}
            onChange={(e) => setPattern(e.target.value)}
            className="font-mono"
          />
        </Field>
        <fieldset className="mt-4">
          <legend className="sr-only">Options</legend>
          <div className="flex flex-wrap gap-2">
            {FLAGS.map(({ flag, label }) => {
              const active = flags.includes(flag)
              return (
                <button
                  key={flag}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setFlags(active ? flags.replace(flag, "") : flags + flag)
                  }
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                    active && "border-primary bg-primary/10 hover:bg-primary/15"
                  )}
                >
                  <code className="font-semibold">{flag}</code>
                  {label}
                </button>
              )
            })}
          </div>
        </fieldset>
      </Panel>

      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <TextPane
          mono
          label="Test text"
          value={text}
          onChange={setText}
          className="h-60"
        />
        <div className="min-w-0">
          <h2
            className="mb-2 flex min-h-11 items-center font-medium"
            aria-live="polite"
          >
            {!shown
              ? "Matches"
              : count === 0
                ? "No matches"
                : `${count}${shown.more ? "+" : ""} ${count === 1 ? "match" : "matches"}`}
          </h2>
          {runError && ready ? (
            <Notice tone="error">{runError}</Notice>
          ) : (
            <div className="h-60 overflow-auto rounded-lg border bg-card p-3 font-mono text-sm wrap-anywhere whitespace-pre-wrap">
              {shown ? (
                <Highlighted text={shown.source} matches={shown.matches} />
              ) : (
                text
              )}
            </div>
          )}
        </div>
      </div>

      {shown && shown.matches.some((m) => m.groups.length > 0) && (
        <Panel title="Groups">
          <ol className="max-h-96 divide-y overflow-y-auto">
            {shown.matches.slice(0, SHOWN).map((match, i) => (
              <li key={i} className="py-2 font-mono text-sm">
                <p className="font-semibold wrap-anywhere">
                  {match.text || "(empty)"}
                </p>
                {match.groups.map((group, n) => (
                  <p key={n} className="mt-1 wrap-anywhere">
                    <span className="text-muted-foreground">
                      {/^\d+$/.test(group.name) ? `$${group.name}` : group.name}
                      :{" "}
                    </span>
                    {group.value ?? (
                      <span className="text-muted-foreground">not used</span>
                    )}
                  </p>
                ))}
              </li>
            ))}
          </ol>
          {count > SHOWN && (
            <p className="mt-3 text-sm text-muted-foreground">
              Showing the first {SHOWN}.
            </p>
          )}
        </Panel>
      )}

      <Panel>
        <Field
          label="Replace with"
          htmlFor={replaceId}
          hint="Use $1 for the first group and $& for the whole match."
        >
          <Input
            id={replaceId}
            value={replacement}
            spellCheck={false}
            onChange={(e) => setReplacement(e.target.value)}
            className="font-mono"
          />
        </Field>
        <div className="mt-4">
          <TextPane
            mono
            label="After replacing"
            value={shown?.replaced ?? ""}
            className="h-32"
          />
        </div>
      </Panel>
    </div>
  )
}
