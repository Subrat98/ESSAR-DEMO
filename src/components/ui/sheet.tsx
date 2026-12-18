import * as DialogPrimitive from "@radix-ui/react-dialog"
import type { LucideIcon } from "lucide-react"
import { X } from "lucide-react"
import * as React from "react"
import { cn } from "@/lib/utils"
import { DialogOverlay } from "./dialog"

export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close

interface SheetContentProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  size?: "sm" | "md" | "lg" | "full"
}

const SIZE_CLASSES: Record<NonNullable<SheetContentProps["size"]>, string> = {
  sm: "right-0 top-0 h-full w-full border-l max-w-md",
  md: "right-0 top-0 h-full w-full border-l max-w-xl",
  lg: "right-0 top-0 h-full w-full border-l max-w-2xl",
  full: "inset-0 h-full w-full",
}

export const SheetContent = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>, SheetContentProps>(
  ({ className, children, size = "md", ...props }, ref) => (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "sheet-content fixed z-50 flex flex-col border-border bg-surface shadow-[var(--shadow-popover)]",
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm text-text-muted opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <X className="h-5 w-5" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  ),
)
SheetContent.displayName = "SheetContent"

export function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1 border-b border-border px-6 py-4", className)} {...props} />
}
export function SheetBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex-1 overflow-y-auto px-6 py-4", className)} {...props} />
}
export function SheetFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("no-print flex items-center justify-end gap-2 border-t border-border px-6 py-4", className)} {...props} />
}
export const SheetTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn("text-base font-semibold text-text", className)} {...props} />
))
SheetTitle.displayName = "SheetTitle"

/** A soft red-tinted header band with an icon chip, for full-page form popups. */
export function SheetHeaderTinted({ icon: Icon, title }: { icon: LucideIcon; title: React.ReactNode }) {
  return (
    <SheetHeader className="bg-gradient-to-r from-primary-soft/70 via-primary-soft/25 to-transparent">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white shadow-[0_2px_8px_-2px_rgba(220,38,38,0.4)]">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <SheetTitle className="text-lg">{title}</SheetTitle>
      </div>
    </SheetHeader>
  )
}
export const SheetDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn("text-sm text-text-muted", className)} {...props} />
))
SheetDescription.displayName = "SheetDescription"
