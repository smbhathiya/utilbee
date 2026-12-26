"use client"

import { useState } from "react"
import { Droplets, GlassWater } from "lucide-react"

import { WeightField, type WeightUnit } from "@/components/tool/body-fields"
import {
  BigResult,
  EmptyState,
  Field,
  Panel,
  Segmented,
  SelectField,
} from "@/components/tool/controls"

const ACTIVITY = [
  { value: 1, label: "Little or no exercise" },
  { value: 1.12, label: "Light, 1 to 3 days a week" },
  { value: 1.25, label: "Moderate, 3 to 5 days a week" },
  { value: 1.4, label: "Active, 6 to 7 days a week" },
  { value: 1.6, label: "Very active, hard daily training" },
]

const CLIMATE = [
  { value: 1, label: "Mild" },
  { value: 1.15, label: "Hot or humid" },
]

export default function WaterIntake() {
  const [weightKg, setWeightKg] = useState(0)
  const [unit, setUnit] = useState<WeightUnit>("kg")
  const [activity, setActivity] = useState(1.12)
  const [climate, setClimate] = useState(1)

  const liters = weightKg * 0.033 * activity * climate
  const glasses = Math.round(liters / 0.25)
  const valid = weightKg > 0 && weightKg <= 400

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 @2xl:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel>
          <div className="space-y-5">
            <WeightField
              unit={unit}
              onUnitChange={setUnit}
              onChange={setWeightKg}
            />
            <SelectField
              label="Activity"
              value={activity}
              options={ACTIVITY}
              onChange={setActivity}
            />
            <Field label="Climate">
              <Segmented
                label="Climate"
                value={climate}
                options={CLIMATE}
                onChange={setClimate}
              />
            </Field>
          </div>
        </Panel>

        {valid ? (
          <Panel>
            <BigResult
              label="Drink about"
              value={liters.toFixed(1)}
              unit="liters a day"
            >
              <p className="mt-2 text-muted-foreground">
                {Math.round((liters * 1000) / 50) * 50} ml, or{" "}
                {Math.round(liters * 33.814)} US fl oz
              </p>
            </BigResult>
            <div className="mt-6 border-t pt-5">
              <h2 className="font-medium">
                {glasses} {glasses === 1 ? "glass" : "glasses"} of 250 ml
              </h2>
              <div
                className="mt-3 flex flex-wrap gap-2 text-sky-600 dark:text-sky-400"
                aria-hidden
              >
                {Array.from({ length: Math.min(glasses, 40) }, (_, i) => (
                  <GlassWater key={i} className="size-7" strokeWidth={1.5} />
                ))}
              </div>
            </div>
          </Panel>
        ) : (
          <EmptyState icon={Droplets} className="@2xl:min-h-64">
            {weightKg > 400
              ? "Check the weight. It looks too high."
              : "Enter your weight to see a daily amount."}
          </EmptyState>
        )}
      </div>
      <p className="max-w-[75ch] text-sm text-muted-foreground">
        This is a general estimate. Food, tea and coffee also count towards it.
        Ask a doctor if you have a heart or kidney condition.
      </p>
    </div>
  )
}
