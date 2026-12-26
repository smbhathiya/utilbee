"use client"

import { useId, useState } from "react"
import { Eye, EyeOff, LockKeyhole } from "lucide-react"

import { CheckRow, Field, Notice, Panel } from "@/components/tool/controls"
import { DownloadButton, RunButton } from "@/components/tool/file-parts"
import { PdfFileRow } from "@/components/tool/pdf-file-row"
import { PdfStart } from "@/components/tool/pdf-start"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { usePdfFile } from "@/hooks/use-pdf-file"
import { baseName } from "@/lib/files"
import { errorText, runPdfJob } from "@/lib/pdf"

export default function PdfProtect() {
  const passwordId = useId()
  const repeatId = useId()
  const { pdf, reading, error, setError, choose, reset } = usePdfFile()
  const [password, setPassword] = useState("")
  const [repeat, setRepeat] = useState("")
  const [visible, setVisible] = useState(false)
  const [printing, setPrinting] = useState(true)
  const [copying, setCopying] = useState(true)
  const [editing, setEditing] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)

  if (!pdf) {
    return (
      <PdfStart
        reading={reading}
        error={error}
        hint="Drop a file here or browse, then choose a password."
        onFiles={choose}
      />
    )
  }

  const mismatch = !visible && repeat !== "" && repeat !== password
  const ready = password.length >= 4 && (visible || repeat === password)

  const protect = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready || busy) return
    setBusy(true)
    setError(null)
    try {
      setResult(
        await runPdfJob({
          type: "protect",
          file: pdf.file,
          password,
          permissions: { printing, copying, editing },
        })
      )
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }
  /** Any edit makes the finished file out of date. */
  const edit =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value)
      setResult(null)
    }

  return (
    <Panel className="max-w-2xl">
      <PdfFileRow
        file={pdf.file}
        pageCount={pdf.pageCount}
        disabled={busy}
        onReset={() => {
          reset()
          setResult(null)
          setPassword("")
          setRepeat("")
        }}
      />
      <form onSubmit={protect} className="mt-5 space-y-5">
        <Field
          label="Password"
          htmlFor={passwordId}
          hint="At least 4 characters. Longer is safer."
        >
          <div className="flex gap-2">
            <Input
              id={passwordId}
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              maxLength={64}
              value={password}
              onChange={(e) => edit(setPassword)(e.target.value)}
            />
            <Button
              variant="outline"
              size="icon"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setVisible(!visible)}
              type="button"
            >
              {visible ? <EyeOff /> : <Eye />}
            </Button>
          </div>
        </Field>
        {!visible && (
          <Field
            label="Repeat password"
            htmlFor={repeatId}
            error={mismatch ? "The passwords do not match." : null}
          >
            <Input
              id={repeatId}
              type="password"
              autoComplete="new-password"
              maxLength={64}
              value={repeat}
              aria-invalid={mismatch || undefined}
              onChange={(e) => edit(setRepeat)(e.target.value)}
            />
          </Field>
        )}
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">
            People with the password may
          </legend>
          <CheckRow
            label="Print"
            checked={printing}
            onChange={edit(setPrinting)}
          />
          <CheckRow
            label="Copy text and images"
            checked={copying}
            onChange={edit(setCopying)}
          />
          <CheckRow
            label="Edit, comment and fill in forms"
            checked={editing}
            onChange={edit(setEditing)}
          />
          {!(printing && copying && editing) && (
            <p className="text-sm text-muted-foreground">
              Most PDF apps respect these limits, but some ignore them.
            </p>
          )}
        </fieldset>
        <Notice tone="info">
          Keep the password somewhere safe. Nobody, including UtilBEE, can
          recover it.
        </Notice>
        {error && <Notice tone="error">{error}</Notice>}
        {result ? (
          <DownloadButton
            blob={result}
            filename={`${baseName(pdf.file.name)}-protected.pdf`}
            label="Download protected PDF"
          />
        ) : (
          <RunButton
            type="submit"
            icon={LockKeyhole}
            busy={busy}
            busyLabel="Protecting…"
            disabled={!ready}
          >
            Protect PDF
          </RunButton>
        )}
      </form>
    </Panel>
  )
}
