"use client"

import { useState } from "react"
import { Ruler } from "lucide-react"

import { HeightField, KG_PER_LB } from "@/components/tool/body-fields"
import {
  BigResult,
  EmptyState,
  Field,
  Panel,
  Segmented,
} from "@/components/tool/controls"

type Sex = "male" | "female"

/** Each formula is a base weight at 5 ft plus kilograms per extra inch. */
const FORMULAS = [
  { name: "Devine", male: [50, 2.3], female: [45.5, 2.3] },
  { name: "Robinson", male: [52, 1.9], female: [49, 1.7] },
  { name: "Miller", male: [56.2, 1.41], female: [53.1, 1.36] },
] as const

const round = (n: number) => Math.round(n * 10) / 10
const lb = (kg: number) => Math.round(kg / KG_PER_LB)

export default function IdealWeight() {
  const [heightCm, setHeightCm] = useState(0)
  const [sex, setSex] = useState<Sex>("male")

  const valid = heightCm >= 100 && heightCm <= 250
  const inchesOver = heightCm / 2.54 - 60
  const results = FORMULAS.map((formula) => ({
    name: formula.name,
    kg: round(formula[sex][0] + formula[sex][1] * inchesOver),
  }))
  const average = round(results.reduce((sum, r) => sum + r.kg, 0) / 3)
  const squared = (heightCm / 100) ** 2
  const min = 18.5 * squared
  const max = 24.9 * squared
  const largest = Math.max(...results.map((r) => r.kg))

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel>
          <div className="space-y-5">
            <Field label="Sex" hint="The formulas differ for men and women.">
              <Segmented
                label="Sex"
                value={sex}
                options={[
                  { value: "male", label: "Male" },
                  { value: "female", label: "Female" },
                ]}
                onChange={setSex}
              />
            </Field>
            <HeightField
              onChange={setHeightCm}
              error={
                heightCm > 0 && !valid
                  ? "Enter a height between 100 and 250 cm (3 ft 4 in to 8 ft 2 in)."
                  : null
              }
            />
          </div>
        </Panel>

        {valid ? (
          <Panel>
            <BigResult
              label="Healthy weight range"
              value={`${Math.round(min)} to ${Math.round(max)}`}
              unit="kg"
            >
              <p className="mt-2 text-muted-foreground">
                {lb(min)} to {lb(max)} lb, based on a BMI of 18.5 to 24.9
              </p>
            </BigResult>

            <div className="mt-6 border-t pt-5">
              <h2 className="font-medium">
                {inchesOver >= 0
                  ? `Clinical formulas average ${average} kg (${lb(average)} lb)`
                  : "Clinical formulas"}
              </h2>
              {inchesOver >= 0 ? (
                <ul className="mt-4 space-y-4">
                  {results.map((r) => (
                    <li key={r.name}>
                      <div className="flex justify-between gap-4 text-sm">
                        <span>{r.name}</span>
                        <span className="tabular-nums">
                          <span className="font-medium">{r.kg} kg</span>{" "}
                          <span className="text-muted-foreground">
                            {lb(r.kg)} lb
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-tone transition-[width] duration-300 tone-health"
                          style={{ width: `${(r.kg / largest) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Devine, Robinson and Miller only apply from 152 cm (5 ft), so
                  use the healthy range above.
                </p>
              )}
            </div>
          </Panel>
        ) : (
          <EmptyState icon={Ruler} className="@2xl:min-h-64">
            Enter your height to see healthy weight estimates.
          </EmptyState>
        )}
      </div>
      <p className="max-w-[75ch] text-sm text-muted-foreground">
        These are estimates for average adults. They do not account for muscle,
        bone density or ethnicity. Ask a doctor for personal advice.
      </p>
    </div>
  )
}
