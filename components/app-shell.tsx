"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Menu, Search, X } from "lucide-react"
import { Dialog } from "radix-ui"

import { CommandMenu } from "@/components/command-menu"
import { Footer } from "@/components/footer"
import { ModeToggle } from "@/components/mode-toggle"
import { CategoryMenus, ToolSheet } from "@/components/site-nav"
import { Button } from "@/components/ui/button"

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="flex min-h-11 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Image src="/logo.svg" alt="" width={32} height={32} priority />
      <span className="text-lg font-semibold tracking-tight">UtilBEE</span>
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setMenuOpen(false)
        setSearchOpen((open) => !open)
      }
    }
    // Close the sheet if the window grows into the desktop layout.
    const desktop = window.matchMedia("(min-width: 64rem)")
    const onResize = () => desktop.matches && setMenuOpen(false)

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
          <div className="hidden lg:block">
            <CategoryMenus />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="mr-1 hidden h-10 w-48 items-center gap-2 rounded-lg border border-input bg-card px-3 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 xl:flex"
            >
              <Search className="size-4" aria-hidden />
              Search tools
              <kbd className="ml-auto font-sans text-xs">Ctrl K</kbd>
            </button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search tools"
              onClick={() => setSearchOpen(true)}
              className="xl:hidden"
            >
              <Search className="size-5" />
            </Button>
            <ModeToggle />
            <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
              <Dialog.Trigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open tool menu"
                  className="-mr-2 lg:hidden"
                >
                  <Menu className="size-5" />
                </Button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Content
                  aria-describedby={undefined}
                  className="fixed inset-0 z-50 flex flex-col bg-background outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
                >
                  <Dialog.Title className="sr-only">Tool menu</Dialog.Title>
                  <div className="flex h-16 shrink-0 items-center justify-between border-b px-4 sm:px-6">
                    <Brand onClick={() => setMenuOpen(false)} />
                    <Dialog.Close asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Close menu"
                        className="-mr-2"
                      >
                        <X className="size-5" />
                      </Button>
                    </Dialog.Close>
                  </div>
                  <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-5 pb-10 sm:px-6">
                    <ToolSheet onNavigate={() => setMenuOpen(false)} />
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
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

      <CommandMenu open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}
