import type { ReactNode } from "react"
import { useEffect } from "react"
import { Toaster } from "sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useAppStore } from "@/store"

export function Providers({ children }: { children: ReactNode }) {
  const theme = useAppStore((s) => s.theme)

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
  }, [theme])

  return (
    <TooltipProvider delayDuration={200}>
      {children}
      <Toaster
        position="top-right"
        richColors
        toastOptions={{
          classNames: {
            toast: "!rounded-[var(--radius-card)] !border !border-border !bg-surface !text-text !shadow-[var(--shadow-popover)]",
          },
        }}
      />
    </TooltipProvider>
  )
}
