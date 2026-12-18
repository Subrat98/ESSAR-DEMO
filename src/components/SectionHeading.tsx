import type { LucideIcon } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"
import { CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export type SectionColor = "primary" | "accent" | "success" | "warning" | "danger" | "info"

const SECTION_ICON_CLASSES: Record<SectionColor, string> = {
  primary: "bg-primary-soft text-primary",
  accent: "bg-accent/15 text-accent",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
}

const SECTION_BORDER_VARS: Record<SectionColor, string> = {
  primary: "var(--color-primary)",
  accent: "var(--color-accent)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
  info: "var(--color-info)",
}

export function SectionTitle({ icon: Icon, color, children }: { icon: LucideIcon; color: SectionColor; children: ReactNode }) {
  return (
    <CardTitle className="flex items-center gap-2.5">
      <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px]", SECTION_ICON_CLASSES[color])}>
        <Icon className="h-4 w-4" />
      </span>
      {children}
    </CardTitle>
  )
}

export function sectionBorder(color: SectionColor): CSSProperties {
  return { borderTop: `3px solid ${SECTION_BORDER_VARS[color]}` }
}

export function sectionTint(color: SectionColor): string {
  return SECTION_ICON_CLASSES[color].split(" ")[0]
}

const SECTION_CARD_CLASSES: Record<SectionColor, string> = {
  primary: "border-primary/15 bg-primary-soft/20",
  accent: "border-accent/15 bg-accent/5",
  success: "border-success/15 bg-success-soft/20",
  warning: "border-warning/15 bg-warning-soft/20",
  danger: "border-danger/15 bg-danger-soft/20",
  info: "border-info/15 bg-info-soft/20",
}

/** A soft-tinted bordered card with an icon title, for grouping related form fields inside a popup. */
export function SectionCard({
  icon,
  color,
  title,
  children,
  className,
}: {
  icon: LucideIcon
  color: SectionColor
  title: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn("rounded-[var(--radius-card)] border p-4", SECTION_CARD_CLASSES[color], className)}>
      <SectionTitle icon={icon} color={color}>
        {title}
      </SectionTitle>
      <div className="mt-3">{children}</div>
    </section>
  )
}
