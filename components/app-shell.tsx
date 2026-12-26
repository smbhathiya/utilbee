"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { Menu, Search } from "lucide-react"

import { Brand } from "@/components/brand"
import { Footer } from "@/components/footer"
import { ModeToggle } from "@/components/mode-toggle"
import { CategoryMenus } from "@/components/site-nav"
import { Button } from "@/components/ui/button"

// Most visits never open these, so their code waits for the first use.
const CommandMenu = dynamic(() => import("@/components/command-menu"), {
  ssr: false,
})
const MobileMenu = dynamic(() => import("@/components/mobile-menu"), {
  ssr: false,
})

export function AppShell({ children }: { children: React.ReactNode }) {
  const [overlay, setOverlay] = useState<"menu" | "search" | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  const open = (next: "menu" | "search") => {
    opener.current = document.activeElement as HTMLElement | null
    setOverlay(next)
  }
  const close = () => {
    setOverlay(null)
    // Give focus back once the dialog has let go of it.
    setTimeout(() => opener.current?.focus({ preventScroll: true }), 0)
  }

  const toggleSearch = useEffectEvent(() => {
    if (overlay === "search") close()
    else if (overlay === "menu") setOverlay("search")
    else open("search")
  })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        toggleSearch()
      }
    }
    // Close the menu if the window grows into the desktop layout.
    const desktop = window.matchMedia("(min-width: 80rem)")
    const onResize = () => {
      if (desktop.matches) {
        setOverlay((current) => (current === "menu" ? null : current))
      }
    }

    window.addEventListener("keydown", onKeyDown)
    desktop.addEventListener("change", onResize)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      desktop.removeEventListener("change", onResize)
    }
  }, [])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto flex h-16 w-full max-w-[80rem] items-center gap-6 px-4 sm:px-6 lg:px-10">
          <Brand />
          <div className="hidden xl:block">
            <CategoryMenus />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => open("search")}
              className="mr-1 hidden h-10 w-48 items-center gap-2 rounded-lg border border-input bg-card px-3 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 2xl:flex"
            >
              <Search className="size-4" aria-hidden />
              Search tools
              <kbd className="ml-auto font-sans text-xs">Ctrl K</kbd>
            </button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search tools"
              onClick={() => open("search")}
              className="2xl:hidden"
            >
              <Search className="size-5" />
            </Button>
            <ModeToggle />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open tool menu"
              onClick={() => open("menu")}
              className="-mr-2 xl:hidden"
            >
              <Menu className="size-5" />
            </Button>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[80rem] flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-10 lg:py-10"
      >
        {children}
      </main>
      <Footer />

      {overlay === "search" && <CommandMenu onClose={close} />}
      {overlay === "menu" && <MobileMenu onClose={close} />}
    </div>
  )
}
