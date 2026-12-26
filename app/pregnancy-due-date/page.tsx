"use client"

import { useId, useState } from "react"
import { Baby, Check } from "lucide-react"

import { ClientOnly } from "@/components/tool/client-only"
import {
  EmptyState,
  Field,
  Notice,
  Panel,
  StatList,
} from "@/components/tool/controls"
import { Input } from "@/components/ui/input"
import {
  addDays,
  daysBetween,
  formatLongDate,
  fromInputDate,
  startOfToday,
  toInputDate,
} from "@/lib/dates"
import { cn } from "@/lib/utils"

const TERM_DAYS = 280
const MAX_WEEKS = 44

const MILESTONES = [
  { week: 6, label: "Heartbeat can be detected" },
  { week: 11, label: "First trimester scan (weeks 11 to 13)" },
  { week: 14, label: "Second trimester begins" },
  { week: 18, label: "Anatomy scan (weeks 18 to 22)" },
  { week: 24, label: "Viability milestone" },
  { week: 28, label: "Third trimester begins" },
  { week: 37, label: "Early term" },
  { week: 39, label: "Full term" },
  { week: 40, label: "Due date" },
]

function Result({ start, today }: { start: Date; today: Date }) {
  const day = daysBetween(start, today)
  const week = Math.floor(day / 7)
  const due = addDays(start, TERM_DAYS)
  const remaining = TERM_DAYS - day
  const trimester = week < 14 ? "First" : week < 28 ? "Second" : "Third"
  const progress = Math.min(100, Math.round((day / TERM_DAYS) * 100))

  return (
    <div className="space-y-6">
      <Panel>
        <div aria-live="polite">
          <p className="text-sm text-muted-foreground">Estimated due date</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {formatLongDate(due, true)}
          </p>
        </div>
        <div className="mt-6">
          <div
            role="progressbar"
            aria-label="Pregnancy progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {progress}% of 40 weeks
          </p>
        </div>
        <div className="mt-6 border-t pt-4">
          <StatList
            items={[
              {
                label: "Today",
                value: `${week} weeks, ${day % 7} ${day % 7 === 1 ? "day" : "days"}`,
              },
              { label: "Trimester", value: trimester },
              {
                label: remaining >= 0 ? "Days to go" : "Days past due date",
                value: Math.abs(remaining),
              },
            ]}
          />
        </div>
      </Panel>

      <Panel title="Milestones">
        <ol className="space-y-1">
          {MILESTONES.map((m) => {
            const passed = week >= m.week
            return (
              <li
                key={m.week}
                className="flex items-center gap-3 py-2 text-sm sm:text-base"
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full border",
                    passed && "border-success bg-success text-card"
                  )}
                >
                  {passed && <Check className="size-4" aria-label="Reached" />}
                </span>
                <span className={cn(!passed && "text-muted-foreground")}>
                  {m.label}
                </span>
                <span className="ml-auto shrink-0 text-right text-sm text-muted-foreground">
                  Week {m.week}
                  <span className="hidden @lg:inline">
                    , {formatLongDate(addDays(start, m.week * 7))}
                  </span>
                </span>
              </li>
            )
          })}
        </ol>
      </Panel>
    </div>
  )
}

function DueDateCalculator() {
  const id = useId()
  const [value, setValue] = useState("")
  const today = startOfToday()
  const start = fromInputDate(value)
  const days = start ? daysBetween(start, today) : 0

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel>
          <Field
            label="First day of your last period"
            htmlFor={id}
            hint="The due date is 280 days after this day."
          >
            <Input
              id={id}
              type="date"
              min={toInputDate(addDays(today, -MAX_WEEKS * 7))}
              max={toInputDate(today)}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </Field>
        </Panel>
        {!start ? (
          <EmptyState icon={Baby} className="@2xl:min-h-64">
            Choose the first day of your last period to see your due date.
          </EmptyState>
        ) : days < 0 ? (
          <Notice tone="error">
            This date is in the future. Choose today or earlier.
          </Notice>
        ) : days > MAX_WEEKS * 7 ? (
          <Notice tone="error">
            This date is more than {MAX_WEEKS} weeks ago. Check the year.
          </Notice>
        ) : (
          <Result start={start} today={today} />
        )}
      </div>
      <p className="max-w-[75ch] text-sm text-muted-foreground">
        This uses Naegele&apos;s rule and assumes a 28-day cycle. Your doctor
        may give a different date after a scan.
      </p>
    </div>
  )
}

export default function Page() {
  return (
    <ClientOnly>
      <DueDateCalculator />
    </ClientOnly>
  )
}
