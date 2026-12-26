"use client"

import { useState } from "react"
import { RefreshCw } from "lucide-react"

import { ClientOnly } from "@/components/tool/client-only"
import {
  CheckRow,
  CopyButton,
  Field,
  Panel,
  Segmented,
  SliderField,
} from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import {
  generatePassword,
  passwordEntropy,
  type PasswordOptions,
} from "@/lib/password"
import { cn } from "@/lib/utils"

const DEFAULTS: PasswordOptions = {
  length: 16,
  lower: true,
  upper: true,
  number: true,
  symbol: true,
  excludeSimilar: false,
  pronounceable: false,
}

const COUNTS = [1, 5, 10, 20].map((n) => ({ value: n, label: String(n) }))

const STRENGTH = [
  { min: 90, label: "Very strong", bars: 4, color: "bg-emerald-500" },
  { min: 70, label: "Strong", bars: 3, color: "bg-emerald-500" },
  { min: 45, label: "Fair", bars: 2, color: "bg-amber-500" },
  { min: 0, label: "Weak", bars: 1, color: "bg-red-500" },
]

const createList = (options: PasswordOptions, count: number) =>
  Array.from({ length: count }, () => generatePassword(options))

function PasswordGenerator() {
  const [options, setOptions] = useState(DEFAULTS)
  const [count, setCount] = useState(1)
  const [passwords, setPasswords] = useState(() => createList(DEFAULTS, 1))
  const [history, setHistory] = useState<string[]>([])

  const update = (change: Partial<PasswordOptions>, nextCount = count) => {
    const next = { ...options, ...change }
    setOptions(next)
    setCount(nextCount)
    setPasswords(createList(next, nextCount))
  }

  const regenerate = () => {
    // Keep what was on screen, in case it was already in use somewhere.
    setHistory((prev) => [...passwords, ...prev].slice(0, 10))
    setPasswords(createList(options, count))
  }

  const bits = passwordEntropy(options)
  const strength = STRENGTH.find((s) => bits >= s.min) ?? STRENGTH[3]
  const selectedTypes = [
    options.lower,
    options.upper,
    options.number,
    options.symbol,
  ].filter(Boolean).length

  const typeRow = (
    key: "lower" | "upper" | "number" | "symbol",
    label: string,
    hint: string
  ) => (
    <CheckRow
      label={label}
      hint={hint}
      checked={
        options.pronounceable && key !== "upper"
          ? key === "lower"
          : options[key]
      }
      // At least one type has to stay on.
      disabled={
        options.pronounceable
          ? key !== "upper"
          : options[key] && selectedTypes === 1
      }
      onChange={(checked) => update({ [key]: checked })}
    />
  )

  return (
    <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-6">
        <Panel>
          {count === 1 ? (
            <output className="block min-h-16 font-mono text-2xl leading-snug font-medium break-all sm:text-3xl">
              {passwords[0]}
            </output>
          ) : (
            <ul className="max-h-96 divide-y overflow-y-auto">
              {passwords.map((password, i) => (
                <li
                  key={`${i}-${password}`}
                  className="flex items-center justify-between gap-3 py-1.5"
                >
                  <code className="min-w-0 font-mono break-all">
                    {password}
                  </code>
                  <CopyButton
                    text={password}
                    iconOnly
                    label="Copy password"
                    variant="ghost"
                  />
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5">
            <div className="flex gap-1.5" aria-hidden>
              {[1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className={cn(
                    "h-2 flex-1 rounded-full",
                    bar <= strength.bars ? strength.color : "bg-muted"
                  )}
                />
              ))}
            </div>
            <p className="mt-2 text-sm">
              <span className="font-medium">{strength.label}</span>{" "}
              <span className="text-muted-foreground">
                about {bits} bits of randomness
              </span>
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <CopyButton
              variant="default"
              text={passwords.join("\n")}
              label={count === 1 ? "Copy password" : "Copy all"}
              className="flex-1"
            />
            <Button variant="outline" onClick={regenerate} className="flex-1">
              <RefreshCw /> New {count === 1 ? "password" : "passwords"}
            </Button>
          </div>
        </Panel>

        {history.length > 0 && (
          <Panel
            title="Earlier passwords"
            action={
              <Button variant="ghost" size="sm" onClick={() => setHistory([])}>
                Clear
              </Button>
            }
          >
            <ul className="divide-y">
              {history.map((password, i) => (
                <li
                  key={`${i}-${password}`}
                  className="flex items-center justify-between gap-3 py-1"
                >
                  <code className="min-w-0 truncate font-mono text-sm">
                    {password}
                  </code>
                  <CopyButton
                    text={password}
                    iconOnly
                    label="Copy password"
                    variant="ghost"
                  />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">
              This list disappears when you leave the page.
            </p>
          </Panel>
        )}
      </div>

      <Panel>
        <div className="space-y-6">
          <SliderField
            label="Length"
            value={options.length}
            min={6}
            max={64}
            unit=" characters"
            onChange={(length) => update({ length })}
          />
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Include</legend>
            {typeRow("lower", "Lowercase letters", "a to z")}
            {typeRow("upper", "Uppercase letters", "A to Z")}
            {typeRow("number", "Numbers", "0 to 9")}
            {typeRow("symbol", "Symbols", "! @ # $ % and more")}
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Readability</legend>
            <CheckRow
              label="Avoid look-alikes"
              hint="Leaves out i, l, 1, L, o, 0, O and I"
              checked={options.excludeSimilar}
              onChange={(excludeSimilar) => update({ excludeSimilar })}
            />
            <CheckRow
              label="Easy to say"
              hint="Letters only, so make it longer"
              checked={options.pronounceable}
              onChange={(pronounceable) => update({ pronounceable })}
            />
          </fieldset>
          <Field label="How many">
            <Segmented
              label="How many"
              value={count}
              options={COUNTS}
              onChange={(next) => update({}, next)}
            />
          </Field>
        </div>
      </Panel>
    </div>
  )
}

export default function Page() {
  return (
    <ClientOnly>
      <PasswordGenerator />
    </ClientOnly>
  )
}
