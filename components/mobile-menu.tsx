"use client"

import { X } from "lucide-react"
import { Dialog } from "radix-ui"

import { Brand } from "@/components/brand"
import { ToolSheet } from "@/components/site-nav"
import { Button } from "@/components/ui/button"

/** Full-page tool menu for phones and tablets. Loaded when first opened. */
export default function MobileMenu({ onClose }: { onClose: () => void }) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex animate-in flex-col bg-background fade-in-0 outline-none"
        >
          <Dialog.Title className="sr-only">Tool menu</Dialog.Title>
          <div className="flex h-16 shrink-0 items-center justify-between border-b px-4 sm:px-6">
            <Brand onClick={onClose} />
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
            <ToolSheet onNavigate={onClose} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
