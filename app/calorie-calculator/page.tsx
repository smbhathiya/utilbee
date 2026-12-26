"use client"

import { useId, useState } from "react"
import { Flame } from "lucide-react"

import {
  HeightField,
  WeightField,
  type WeightUnit,
} from "@/components/tool/body-fields"
import {
  BigResult,
  EmptyState,
  Field,
  Notice,
  NumberInput,
  Panel,
  Segmented,
  SelectField,
  StatList,
} from "@/components/tool/controls"
import { ACTIVITY, LOWEST, restingCalories, type Sex } from "@/lib/calories"

const GOALS = [
  { change: -500, label: "Lose weight" },
  { change: -250, label: "Lose weight slowly" },
  { change: 0, label: "Keep your weight" },
  { change: 250, label: "Gain weight slowly" },
  { change: 500, label: "Gain weight" },
]
const round = (n: number) => Math.round(n / 10) * 10
const show = (n: number) => `${n.toLocaleString("en-US")} kcal`

export default function CalorieCalculator() {
  const ageId = useId()
  const [sex, setSex] = useState<Sex>("female")
  const [age, setAge] = useState("")
  const [heightCm, setHeightCm] = useState(0)
  const [weightKg, setWeightKg] = useState(0)
  const [unit, setUnit] = useState<WeightUnit>("kg")
  const [activity, setActivity] = useState(ACTIVITY[1].value)

  const years = Number(age)
  const ageError =
    age !== "" && !(years >= 18 && years <= 100)
      ? "This estimate is for adults from 18 to 100."
      : null
  const heightError =
    heightCm > 0 && (heightCm < 120 || heightCm > 230)
      ? "Enter a height between 120 and 230 cm (3 ft 11 in to 7 ft 6 in)."
      : null
  const weightError = weightKg > 0 && (weightKg < 30 || weightKg > 350)
  const ready =
    !!age &&
    !ageError &&
    heightCm > 0 &&
    !heightError &&
    weightKg > 0 &&
    !weightError

  const resting = restingCalories(sex, weightKg, heightCm, years)
  const daily = round(resting * activity)
  const goals = GOALS.map((goal) => ({
    ...goal,
    calories: daily + goal.change,
  }))
  const tooLow = goals.some((goal) => goal.calories < LOWEST[sex])

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel>
          <div className="space-y-5">
            <Field label="Sex" hint="The formula differs for women and men.">
              <Segmented
                label="Sex"
                value={sex}
                options={[
                  { value: "female", label: "Female" },
                  { value: "male", label: "Male" },
                ]}
                onChange={setSex}
              />
            </Field>
            <Field label="Age" htmlFor={ageId} error={ageError}>
              <NumberInput
                id={ageId}
                unit="years"
                value={age}
                invalid={!!ageError}
                onChange={setAge}
              />
            </Field>
            <HeightField onChange={setHeightCm} error={heightError} />
            <WeightField
              unit={unit}
              onUnitChange={setUnit}
              onChange={setWeightKg}
            />
            {weightError && (
              <Notice tone="error">
                Enter a weight between 30 and 350 kg (66 to 772 lb).
              </Notice>
            )}
            <SelectField
              label="Activity"
              value={activity}
              options={ACTIVITY}
              onChange={setActivity}
            />
          </div>
        </Panel>

        {ready ? (
          <Panel>
            <BigResult label="To keep your weight, per day" value={show(daily)}>
              <p className="mt-2 text-muted-foreground">
                Your body uses about {show(round(resting))} of this at rest.
              </p>
            </BigResult>
            <div className="mt-6 border-t pt-4">
              <h2 className="mb-1 font-medium">Daily calories by goal</h2>
              <StatList
                items={goals.map((goal) => ({
                  label: goal.label,
                  value:
                    goal.calories < LOWEST[sex]
                      ? "Too low"
                      : show(goal.calories),
                }))}
              />
              {tooLow && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Eating less than {show(LOWEST[sex])} a day is not advised
                  without medical supervision.
                </p>
              )}
            </div>
          </Panel>
        ) : (
          <EmptyState icon={Flame} className="@2xl:min-h-96">
            Fill in your details to see your daily calories.
          </EmptyState>
        )}
      </div>
      <p className="max-w-[75ch] text-sm text-muted-foreground">
        This is an estimate from the Mifflin-St Jeor equation. Real needs can
        differ by 10% or more. It does not apply during pregnancy or
        breastfeeding. If you have a medical condition or a history of an eating
        disorder, ask a doctor or dietitian first.
      </p>
    </div>
  )
}
