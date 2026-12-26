import pkg from "@/package.json"

export function Footer() {
  return (
    <footer className="mt-8 border-t">
      <div className="mx-auto flex w-full max-w-[80rem] flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
        <p>Your files and text stay on your device. Nothing is uploaded.</p>
        <p>
          UtilBEE {pkg.version}, made by{" "}
          <a
            href="https://bhathiya.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4 hover:text-brand"
          >
            bhathiya.dev
          </a>
        </p>
      </div>
    </footer>
  )
}
