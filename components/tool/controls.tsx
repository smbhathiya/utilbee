"use client"

import { useId, useState } from "react"
import {
  Check,
  CircleAlert,
  CircleCheck,
  Copy,
  X,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useCopy } from "@/hooks/use-copy"
import { cn } from "@/lib/utils"

/** A bordered work surface with an optional heading and heading action. */
export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section
      className={cn("min-w-0 rounded-xl border bg-card p-4 sm:p-6", className)}
    >
      {(title || action) && (
        <div className="mb-4 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {title && <h2 className="text-lg font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Label and optional value or hint around one form control. */
export function Field({
  label,
  htmlFor,
  aside,
  hint,
  error,
  children,
}: {
  label: string
  htmlFor?: string
  aside?: React.ReactNode
  hint?: string
  error?: string | null
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex min-h-6 items-center justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

/** One choice out of a few. Real radio inputs, so arrow keys work. */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  size = "md",
  className,
}: {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  size?: "sm" | "md"
  className?: string
}) {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("flex flex-wrap gap-1 rounded-lg bg-muted p-1", className)}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "relative flex flex-1 items-center justify-center rounded-md border border-transparent text-center text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors select-none hover:text-foreground has-checked:border-border has-checked:bg-card has-checked:text-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            size === "sm"
              ? "min-h-8 px-3 pointer-coarse:min-h-10"
              : "min-h-10 px-3 pointer-coarse:min-h-11"
          )}
        >
          <input
            type="radio"
            name={name}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  )
}

export function SelectField<T extends string | number>({
  label,
  value,
  options,
  onChange,
  hideLabel = false,
  className,
}: {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  hideLabel?: boolean
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <label
        htmlFor={id}
        className={hideLabel ? "sr-only" : "block text-sm font-medium"}
      >
        {label}
      </label>
      <Select
        value={String(value)}
        onValueChange={(next) => {
          const match = options.find((o) => String(o.value) === next)
          if (match) onChange(match.value)
        }}
      >
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function SliderField({
  label,
  value,
  min,
  max,
  unit = "",
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  unit?: string
  onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <Field
      label={label}
      htmlFor={id}
      aside={
        <output htmlFor={id} className="text-sm tabular-nums">
          {value}
          {unit}
        </output>
      }
    >
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="block h-8 w-full cursor-pointer pointer-coarse:h-11"
      />
    </Field>
  )
}

export function NumberInput({
  id,
  label,
  value,
  unit,
  placeholder,
  invalid,
  onChange,
}: {
  id?: string
  label?: string
  value: string
  unit: string
  placeholder?: string
  invalid?: boolean
  onChange: (value: string) => void
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <Input
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="[appearance:textfield] pr-12 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
        {unit}
      </span>
    </div>
  )
}

export function CheckRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 items-start gap-3 rounded-lg border p-3 transition-colors",
        disabled ? "opacity-50" : "hover:bg-muted/60"
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-5 shrink-0"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        {hint && (
          <span className="block text-sm text-muted-foreground">{hint}</span>
        )}
      </span>
    </label>
  )
}

const HEX = /^#[0-9a-f]{6}$/i

/** Color picker plus hex box. Only complete colors are passed on. */
export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (hex: string) => void
}) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <Field label={label} htmlFor={id}>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-12 shrink-0 cursor-pointer rounded-lg border border-input bg-card p-1"
        />
        <Input
          id={id}
          value={draft ?? value.toUpperCase()}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            const next = e.target.value.trim()
            const hex = next.startsWith("#") ? next : `#${next}`
            setDraft(next)
            if (HEX.test(hex)) onChange(hex)
          }}
          onBlur={() => setDraft(null)}
          className="font-mono"
        />
      </div>
    </Field>
  )
}

export function Notice({
  tone,
  children,
  onDismiss,
}: {
  tone: "error" | "success" | "info"
  children: React.ReactNode
  onDismiss?: () => void
}) {
  const Icon = tone === "success" ? CircleCheck : CircleAlert
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-lg border p-3 text-sm",
        tone === "error" &&
          "border-destructive/40 bg-destructive/10 text-destructive",
        tone === "success" && "border-success/40 bg-success/10 text-success",
        tone === "info" && "bg-muted text-foreground"
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 wrap-anywhere">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="-m-2 grid size-9 shrink-0 place-items-center rounded-md hover:bg-foreground/10"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

/** Placeholder that says what to do next. */
export function EmptyState({
  icon: Icon,
  children,
  className,
}: {
  icon: LucideIcon
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center text-muted-foreground",
        className
      )}
    >
      <Icon className="size-8 opacity-60" aria-hidden />
      <p className="max-w-[36ch] text-sm text-balance">{children}</p>
    </div>
  )
}

/** Label and value rows for results. */
export function StatList({
  items,
}: {
  items: { label: string; value: React.ReactNode }[]
}) {
  return (
    <dl className="divide-y">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0"
        >
          <dt className="min-w-0 text-sm wrap-anywhere text-muted-foreground">
            {item.label}
          </dt>
          <dd className="max-w-2/3 shrink-0 text-right font-medium wrap-break-word tabular-nums">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function CopyButton({
  text,
  label = "Copy",
  iconOnly = false,
  ...props
}: {
  text: string
  label?: string
  iconOnly?: boolean
} & Omit<React.ComponentProps<typeof Button>, "onClick" | "children">) {
  const { copiedKey, failed, copy } = useCopy()
  const copied = copiedKey !== null && !failed
  const state = failed ? "Copy blocked" : copied ? "Copied" : label
  return (
    <Button
      type="button"
      variant="outline"
      size={iconOnly ? "icon-sm" : undefined}
      {...props}
      disabled={!text || props.disabled}
      onClick={() => copy(text)}
      aria-label={iconOnly ? state : props["aria-label"]}
      title={iconOnly ? state : undefined}
    >
      {copied ? <Check /> : failed ? <X /> : <Copy />}
      {!iconOnly && <span aria-live="polite">{state}</span>}
    </Button>
  )
}

/** The large headline number of a calculator. */
export function BigResult({
  label,
  value,
  unit,
  children,
}: {
  label: string
  value: React.ReactNode
  unit?: string
  children?: React.ReactNode
}) {
  return (
    <div aria-live="polite">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
          {value}
        </span>
        {unit && <span className="text-xl text-muted-foreground">{unit}</span>}
      </p>
      {children}
    </div>
  )
}
