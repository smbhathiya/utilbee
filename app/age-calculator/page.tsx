"use client"

import { useId, useState } from "react"
import { CalendarDays, PartyPopper } from "lucide-react"

import { ClientOnly } from "@/components/tool/client-only"
import {
  BigResult,
  EmptyState,
  Field,
  Notice,
  Panel,
  StatList,
} from "@/components/tool/controls"
import { Input } from "@/components/ui/input"
import {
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

function Result({ birth, today }: { birth: Date; today: Date }) {
  const age = ageBetween(birth, today)
  const totalDays = daysBetween(birth, today)
  const thisYears = addMonths(birth, age.years * 12)
  const isBirthday = age.years > 0 && daysBetween(thisYears, today) === 0
  const next = addMonths(birth, (age.years + 1) * 12)

  return (
    <Panel>
      {isBirthday && (
        <p className="mb-5 flex items-center gap-2 font-medium text-brand">
          <PartyPopper className="size-5" aria-hidden />
          Happy birthday!
        </p>
      )}
      <BigResult
        label="Your age"
        value={age.years}
        unit={age.years === 1 ? "year" : "years"}
      >
        <p className="mt-2 text-lg">
          {plural(age.months, "month")} and {plural(age.days, "day")}
        </p>
      </BigResult>
      <div className="mt-6 border-t pt-4">
        <StatList
          items={[
            {
              label: "Next birthday",
              value: `${formatLongDate(next, true)}, in ${plural(daysBetween(today, next), "day")}`,
            },
            {
              label: "Born on a",
              value: birth.toLocaleDateString("en-US", { weekday: "long" }),
            },
            {
              label: "Months lived",
              value: age.totalMonths.toLocaleString("en-US"),
            },
            {
              label: "Weeks lived",
              value: Math.floor(totalDays / 7).toLocaleString("en-US"),
            },
            { label: "Days lived", value: totalDays.toLocaleString("en-US") },
          ]}
        />
      </div>
    </Panel>
  )
}

function AgeCalculator() {
  const id = useId()
  const [value, setValue] = useState("")
  const today = startOfToday()
  const birth = fromInputDate(value)
  const inFuture = birth !== null && birth > today

  return (
    <div className="grid items-start gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)]">
      <Panel>
        <Field label="Date of birth" htmlFor={id}>
          <Input
            id={id}
            type="date"
            autoComplete="bday"
            min="1900-01-01"
            max={toInputDate(today)}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </Field>
      </Panel>
      {inFuture ? (
        <Notice tone="error">
          This date is in the future. Choose today or earlier.
        </Notice>
      ) : birth ? (
        <Result birth={birth} today={today} />
      ) : (
        <EmptyState icon={CalendarDays} className="@2xl:min-h-64">
          Choose your date of birth to see your exact age.
        </EmptyState>
      )}
    </div>
  )
}

export default function Page() {
  return (
    <ClientOnly>
      <AgeCalculator />
    </ClientOnly>
  )
}
