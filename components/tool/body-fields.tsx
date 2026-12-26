"use client"

import { useId, useState } from "react"

import { Field, NumberInput, Segmented } from "@/components/tool/controls"

export const KG_PER_LB = 0.45359237

export type WeightUnit = "kg" | "lb"

const toText = (n: number, digits = 1) =>
  Number.isFinite(n) && n > 0 ? String(parseFloat(n.toFixed(digits))) : ""

/** Height in cm or feet and inches. Switching units converts the value. */
export function HeightField({
  onChange,
  error,
}: {
  onChange: (cm: number) => void
  error?: string | null
}) {
  const id = useId()
  const [unit, setUnit] = useState<"cm" | "ft">("cm")
  const [cm, setCm] = useState("")
  const [feet, setFeet] = useState("")
  const [inches, setInches] = useState("")

  const fromImperial = (ft: string, inch: string) =>
    ((parseFloat(ft) || 0) * 12 + (parseFloat(inch) || 0)) * 2.54

  const switchUnit = (next: "cm" | "ft") => {
    if (next === "ft") {
      const total = parseFloat(cm) / 2.54
      if (total > 0) {
        const rounded = Math.round(total * 10) / 10
        setFeet(String(Math.floor(rounded / 12)))
        setInches(String(parseFloat((rounded % 12).toFixed(1))))
      }
    } else {
      setCm(toText(fromImperial(feet, inches)))
    }
    setUnit(next)
  }

  return (
    <Field
      label="Height"
      htmlFor={id}
      error={error}
      aside={
        <Segmented
          size="sm"
          label="Height unit"
          value={unit}
          options={[
            { value: "cm", label: "cm" },
            { value: "ft", label: "ft, in" },
          ]}
          onChange={switchUnit}
        />
      }
    >
      {unit === "cm" ? (
        <NumberInput
          id={id}
          unit="cm"
          placeholder="175"
          value={cm}
          invalid={!!error}
          onChange={(value) => {
            setCm(value)
            onChange(parseFloat(value) || 0)
          }}
        />
      ) : (
        <div className="flex gap-2">
          <NumberInput
            id={id}
            label="Feet"
            unit="ft"
            placeholder="5"
            value={feet}
            invalid={!!error}
            onChange={(value) => {
              setFeet(value)
              onChange(fromImperial(value, inches))
            }}
          />
          <NumberInput
            label="Inches"
            unit="in"
            placeholder="9"
            value={inches}
            invalid={!!error}
            onChange={(value) => {
              setInches(value)
              onChange(fromImperial(feet, value))
            }}
          />
        </div>
      )}
    </Field>
  )
}

/** Weight in kg or lb. Switching units converts the value. */
export function WeightField({
  unit,
  onUnitChange,
  onChange,
}: {
  unit: WeightUnit
  onUnitChange: (unit: WeightUnit) => void
  onChange: (kg: number) => void
}) {
  const id = useId()
  const [text, setText] = useState("")

  return (
    <Field
      label="Weight"
      htmlFor={id}
      aside={
        <Segmented
          size="sm"
          label="Weight unit"
          value={unit}
          options={[
            { value: "kg", label: "kg" },
            { value: "lb", label: "lb" },
          ]}
          onChange={(next) => {
            const n = parseFloat(text)
            setText(toText(next === "lb" ? n / KG_PER_LB : n * KG_PER_LB))
            onUnitChange(next)
          }}
        />
      }
    >
      <NumberInput
        id={id}
        unit={unit}
        placeholder={unit === "kg" ? "70" : "154"}
        value={text}
        onChange={(value) => {
          setText(value)
          const n = parseFloat(value) || 0
          onChange(unit === "kg" ? n : n * KG_PER_LB)
        }}
      />
    </Field>
  )
}
