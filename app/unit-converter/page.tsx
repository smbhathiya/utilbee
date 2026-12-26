"use client"

import { useId, useState } from "react"
import { ArrowLeftRight } from "lucide-react"

import {
  CopyButton,
  Panel,
  SelectField,
  StatList,
} from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { convertUnit, formatNumber, UNIT_GROUPS } from "@/lib/units"
import { cn } from "@/lib/utils"

export default function UnitConverter() {
  const valueId = useId()
  const [groupId, setGroupId] = useState("length")
  const group = UNIT_GROUPS.find((g) => g.id === groupId)!
  const [units, setUnits] = useState({ from: group.from, to: group.to })
  const [text, setText] = useState("1")

  const find = (id: string) => group.units.find((unit) => unit.id === id)!
  const from = find(units.from)
  const to = find(units.to)
  const value = text.trim() === "" ? NaN : Number(text)
  const valid = Number.isFinite(value)
  const result = valid ? formatNumber(convertUnit(value, from, to)) : ""
  const options = group.units.map((unit) => ({
    value: unit.id,
    label: `${unit.label} (${unit.symbol})`,
  }))

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label="What to convert"
        className="grid grid-cols-2 gap-2 @md:grid-cols-4 @4xl:grid-cols-8"
      >
        {UNIT_GROUPS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === groupId}
            onClick={() => {
              setGroupId(item.id)
              setUnits({ from: item.from, to: item.to })
            }}
            className={cn(
              "min-h-11 rounded-lg border bg-card px-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              item.id === groupId &&
                "border-primary bg-primary/10 hover:bg-primary/15"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <Panel>
        <div className="grid items-end gap-4 @2xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="space-y-3">
            <SelectField
              label="From"
              value={units.from}
              options={options}
              onChange={(next) => setUnits({ ...units, from: next })}
            />
            <Input
              id={valueId}
              type="number"
              inputMode="decimal"
              step="any"
              aria-label={`Value in ${from.label}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="h-14 text-2xl font-semibold"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Swap units"
            onClick={() => setUnits({ from: units.to, to: units.from })}
            className="mx-auto @2xl:mb-1.5"
          >
            <ArrowLeftRight className="rotate-90 @2xl:rotate-0" />
          </Button>
          <div className="space-y-3">
            <SelectField
              label="To"
              value={units.to}
              options={options}
              onChange={(next) => setUnits({ ...units, to: next })}
            />
            <div className="flex h-14 items-center gap-2 rounded-lg bg-muted pr-1 pl-3">
              <output
                htmlFor={valueId}
                className="min-w-0 flex-1 truncate text-2xl font-semibold tabular-nums"
              >
                {result || (
                  <span className="text-base font-normal text-muted-foreground">
                    Enter a number
                  </span>
                )}
              </output>
              {result && (
                <CopyButton
                  iconOnly
                  variant="ghost"
                  label="Copy result"
                  text={result.replaceAll(",", "")}
                />
              )}
            </div>
          </div>
        </div>
      </Panel>

      {valid && (
        <Panel title={`${formatNumber(value)} ${from.symbol} in other units`}>
          <StatList
            items={group.units
              .filter((unit) => unit !== from)
              .map((unit) => ({
                label: unit.label,
                value: `${formatNumber(convertUnit(value, from, unit), 6)} ${unit.symbol}`,
              }))}
          />
        </Panel>
      )}
    </div>
  )
}
