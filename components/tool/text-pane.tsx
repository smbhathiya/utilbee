"use client"

import { useId } from "react"
import { Download, X } from "lucide-react"

import { CopyButton } from "@/components/tool/controls"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { downloadBlob } from "@/lib/files"
import { cn } from "@/lib/utils"

/** A tall text box. Without `onChange` it shows a result to copy or save. */
export function TextPane({
  label,
  value,
  onChange,
  placeholder,
  error,
  mono,
  filename,
  className,
}: {
  label: string
  value: string
  onChange?: (value: string) => void
  placeholder?: string
  error?: string | null
  mono?: boolean
  /** Adds a save button to a result. */
  filename?: string
  className?: string
}) {
  const id = useId()
  return (
    <div className="min-w-0">
      <div className="mb-2 flex min-h-11 flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <div className="flex gap-2">
          {onChange ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={!value}
              aria-label={`Clear ${label.toLowerCase()}`}
              onClick={() => onChange("")}
            >
              <X /> Clear
            </Button>
          ) : (
            <>
              <CopyButton size="sm" text={value} disabled={!value} />
              {filename && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!value}
                  onClick={() =>
                    downloadBlob(
                      new Blob([value], { type: "text/plain" }),
                      filename
                    )
                  }
                >
                  <Download /> Save
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <Textarea
        id={id}
        dir="auto"
        value={value}
        readOnly={!onChange}
        placeholder={placeholder}
        spellCheck={mono || !onChange ? false : undefined}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange?.(e.target.value)}
        className={cn(
          "field-sizing-fixed h-72 resize-y bg-card",
          mono && "font-mono text-sm",
          className
        )}
      />
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-2 text-sm wrap-anywhere text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  )
}
