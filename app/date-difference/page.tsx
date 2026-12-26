"use client"

import { useId, useState } from "react"
import { ArrowLeftRight } from "lucide-react"

import { ClientOnly } from "@/components/tool/client-only"
import {
  BigResult,
  CheckRow,
  EmptyState,
  Field,
  Panel,
  Segmented,
  SelectField,
  StatList,
} from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  addDays,
  addMonths,
  ageBetween,
  daysBetween,
  formatLongDate,
  fromInputDate,
  startOfToday,
  toInputDate,
} from "@/lib/dates"

const plural = (n: number, word: string) =>
  `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`

/** Monday to Friday, from `from` up to but not including `to`. */
function countWeekdays(from: Date, days: number) {
  const first = from.getDay()
  let count = Math.floor(days / 7) * 5
  for (let i = 0; i < days % 7; i++) {
    const day = (first + i) % 7
    if (day !== 0 && day !== 6) count++
  }
  return count
}

function DateInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <Field label={label} htmlFor={id}>
      <Input
        id={id}
        type="date"
        min="0100-01-01"
        max="9999-12-31"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  )
}

function Between() {
  const [first, setFirst] = useState(() => toInputDate(startOfToday()))
  const [second, setSecond] = useState("")
  const [inclusive, setInclusive] = useState(false)

  const a = fromInputDate(first)
  const b = fromInputDate(second)
  const [from, to] = a && b && a > b ? [b, a] : [a, b]
  const end = to && inclusive ? addDays(to, 1) : to
  const days = from && end ? daysBetween(from, end) : 0
  const span = from && end ? ageBetween(from, end) : null
  const weekdays = from ? countWeekdays(from, days) : 0

  return (
    <div className="grid items-start gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)]">
      <Panel>
        <div className="space-y-5">
          <DateInput label="Start date" value={first} onChange={setFirst} />
          <DateInput label="End date" value={second} onChange={setSecond} />
          <CheckRow
            label="Count the end date too"
            checked={inclusive}
            onChange={setInclusive}
          />
          <Button
            variant="outline"
            disabled={!second}
            onClick={() => {
              setFirst(second)
              setSecond(first)
            }}
            className="w-full"
          >
            <ArrowLeftRight /> Swap dates
          </Button>
        </div>
      </Panel>
      {span && from && to ? (
        <Panel>
          <BigResult label="Difference" value={plural(days, "day")}>
            <p className="mt-2 text-muted-foreground">
              {formatLongDate(from, true)} to {formatLongDate(to, true)}
            </p>
          </BigResult>
          <div className="mt-6 border-t pt-4">
            <StatList
              items={[
                {
                  label: "Years, months and days",
                  value: [
                    span.years && plural(span.years, "year"),
                    span.months && plural(span.months, "month"),
                    (span.days || !days || !(span.years || span.months)) &&
                      plural(span.days, "day"),
                  ]
                    .filter(Boolean)
                    .join(", "),
                },
                {
                  label: "Weeks",
                  value:
                    plural(Math.floor(days / 7), "week") +
                    (days % 7 ? `, ${plural(days % 7, "day")}` : ""),
                },
                { label: "Monday to Friday", value: plural(weekdays, "day") },
                {
                  label: "Saturday and Sunday",
                  value: plural(days - weekdays, "day"),
                },
                { label: "Hours", value: plural(days * 24, "hour") },
              ]}
            />
          </div>
        </Panel>
      ) : (
        <EmptyState icon={ArrowLeftRight} className="@2xl:min-h-72">
          Choose two dates to see the time between them.
        </EmptyState>
      )}
    </div>
  )
}

function AddTo() {
  const amountId = useId()
  const [start, setStart] = useState(() => toInputDate(startOfToday()))
  const [direction, setDirection] = useState<1 | -1>(1)
  const [amount, setAmount] = useState("30")
  const [unit, setUnit] = useState<"days" | "weeks" | "months" | "years">(
    "days"
  )

  const from = fromInputDate(start)
  const count = Number(amount)
  const valid =
    amount.trim() !== "" &&
    Number.isInteger(count) &&
    count >= 0 &&
    count <= 100_000
  const step = count * direction
  const result =
    from && valid
      ? unit === "days"
        ? addDays(from, step)
        : unit === "weeks"
          ? addDays(from, step * 7)
          : addMonths(from, unit === "months" ? step : step * 12)
      : null
  const inRange =
    result && result.getFullYear() >= 1 && result.getFullYear() <= 9999

  return (
    <div className="grid items-start gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)]">
      <Panel>
        <div className="space-y-5">
          <DateInput label="Start date" value={start} onChange={setStart} />
          <Segmented
            label="Direction"
            value={direction}
            options={[
              { value: 1, label: "Add" },
              { value: -1, label: "Subtract" },
            ]}
            onChange={setDirection}
          />
          <Field
            label="Amount"
            htmlFor={amountId}
            error={
              amount.trim() !== "" && !valid
                ? "Enter a whole number up to 100,000."
                : null
            }
          >
            <Input
              id={amountId}
              type="number"
              inputMode="numeric"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <SelectField
            label="Unit"
            value={unit}
            options={[
              { value: "days", label: "Days" },
              { value: "weeks", label: "Weeks" },
              { value: "months", label: "Months" },
              { value: "years", label: "Years" },
            ]}
            onChange={setUnit}
          />
        </div>
      </Panel>
      {result && inRange ? (
        <Panel>
          <BigResult label="Result" value={formatLongDate(result)}>
            <p className="mt-2 text-muted-foreground">
              {result.toLocaleDateString("en-US", { weekday: "long" })}
            </p>
          </BigResult>
        </Panel>
      ) : (
        <EmptyState icon={ArrowLeftRight} className="@2xl:min-h-72">
          {result
            ? "That date is outside the years 1 to 9999."
            : "Choose a date and an amount."}
        </EmptyState>
      )}
    </div>
  )
}

export default function DateDifference() {
  const [mode, setMode] = useState<"between" | "add">("between")
  return (
    <div className="space-y-6">
      <Segmented
        label="What to work out"
        value={mode}
        options={[
          { value: "between", label: "Between dates" },
          { value: "add", label: "Add or subtract" },
        ]}
        onChange={setMode}
        className="max-w-md"
      />
      <ClientOnly>{mode === "between" ? <Between /> : <AddTo />}</ClientOnly>
    </div>
  )
}
