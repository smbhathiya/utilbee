"use client"

import { useState } from "react"
import { Scale } from "lucide-react"

import {
  HeightField,
  KG_PER_LB,
  WeightField,
  type WeightUnit,
} from "@/components/tool/body-fields"
import {
  BigResult,
  EmptyState,
  Panel,
  StatList,
} from "@/components/tool/controls"
import { cn } from "@/lib/utils"

const SCALE_MIN = 15
const SCALE_MAX = 40

const CATEGORIES = [
  {
    label: "Underweight",
    from: SCALE_MIN,
    to: 18.5,
    color: "bg-sky-500",
    advice: "A dietitian can help you plan healthy weight gain.",
  },
  {
    label: "Healthy weight",
    from: 18.5,
    to: 25,
    color: "bg-emerald-500",
    advice: "Your weight is in the healthy range for your height.",
  },
  {
    label: "Overweight",
    from: 25,
    to: 30,
    color: "bg-amber-500",
    advice: "Regular activity and balanced meals can help.",
  },
  {
    label: "Obese",
    from: 30,
    to: SCALE_MAX,
    color: "bg-red-500",
    advice: "Consider talking to a healthcare professional.",
  },
]

const toPercent = (bmi: number) =>
  Math.min(
    100,
    Math.max(0, ((bmi - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100)
  )

export default function BMICalculator() {
  const [heightCm, setHeightCm] = useState(0)
  const [weightKg, setWeightKg] = useState(0)
  const [unit, setUnit] = useState<WeightUnit>("kg")

  const heightError =
    heightCm > 0 && (heightCm < 50 || heightCm > 272)
      ? "Enter a height between 50 and 272 cm (1 ft 8 in to 8 ft 11 in)."
      : null
  const ready = heightCm > 0 && !heightError && weightKg > 0

  const squared = (heightCm / 100) ** 2
  // Round first so the number shown always matches its category.
  const bmi = ready ? Math.round((weightKg / squared) * 10) / 10 : 0
  const category =
    CATEGORIES.find((c) => bmi < c.to) ?? CATEGORIES[CATEGORIES.length - 1]
  const format = (kg: number) =>
    `${(unit === "kg" ? kg : kg / KG_PER_LB).toFixed(1)} ${unit}`
  const minKg = 18.5 * squared
  const maxKg = 24.9 * squared

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel>
          <div className="space-y-5">
            <HeightField onChange={setHeightCm} error={heightError} />
            <WeightField
              unit={unit}
              onUnitChange={setUnit}
              onChange={setWeightKg}
            />
          </div>
        </Panel>

        {ready ? (
          <Panel>
            <BigResult label="Your BMI" value={bmi.toFixed(1)}>
              <p className="mt-3 flex items-center gap-2 font-medium">
                <span
                  className={cn("size-3 rounded-full", category.color)}
                  aria-hidden
                />
                {category.label}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {category.advice}
              </p>
            </BigResult>

            <div className="mt-8" aria-hidden>
              <div className="relative">
                <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
                  {CATEGORIES.map((c) => (
                    <div
                      key={c.label}
                      className={c.color}
                      style={{
                        width: `${toPercent(c.to) - toPercent(c.from)}%`,
                      }}
                    />
                  ))}
                </div>
                <div
                  className="absolute top-1/2 h-7 w-1.5 -translate-1/2 rounded-full bg-foreground ring-3 ring-card transition-[left] duration-300"
                  style={{ left: `${toPercent(bmi)}%` }}
                />
              </div>
              <div className="relative mt-3 h-5 text-sm text-muted-foreground tabular-nums">
                {[18.5, 25, 30].map((n) => (
                  <span
                    key={n}
                    className="absolute -translate-x-1/2"
                    style={{ left: `${toPercent(n)}%` }}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 border-t pt-4">
              <StatList
                items={[
                  {
                    label: "Healthy range for your height",
                    value: `${format(minKg)} to ${format(maxKg)}`,
                  },
                  ...(bmi < 18.5
                    ? [
                        {
                          label: "To reach the healthy range",
                          value: `Gain ${format(minKg - weightKg)}`,
                        },
                      ]
                    : bmi >= 25
                      ? [
                          {
                            label: "To reach the healthy range",
                            value: `Lose ${format(weightKg - maxKg)}`,
                          },
                        ]
                      : []),
                ]}
              />
            </div>
          </Panel>
        ) : (
          <EmptyState icon={Scale} className="@2xl:min-h-64">
            Enter your height and weight to see your BMI.
          </EmptyState>
        )}
      </div>
      <p className="max-w-[75ch] text-sm text-muted-foreground">
        BMI is a screening measure for adults, not a diagnosis. It does not
        account for muscle, age or pregnancy.
      </p>
    </div>
  )
}
