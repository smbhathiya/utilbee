export type Sex = "female" | "male"

export const ACTIVITY = [
  { value: 1.2, label: "Little or no exercise" },
  { value: 1.375, label: "Light exercise, 1 to 3 days a week" },
  { value: 1.55, label: "Moderate exercise, 3 to 5 days a week" },
  { value: 1.725, label: "Hard exercise, 6 to 7 days a week" },
  { value: 1.9, label: "Physical job or training twice a day" },
]

/** Eating less than this is not advised without medical supervision. */
export const LOWEST: Record<Sex, number> = { female: 1200, male: 1500 }

/** Energy used at rest per day, by the Mifflin-St Jeor equation. */
export const restingCalories = (
  sex: Sex,
  kg: number,
  cm: number,
  age: number
) => 10 * kg + 6.25 * cm - 5 * age + (sex === "male" ? 5 : -161)
