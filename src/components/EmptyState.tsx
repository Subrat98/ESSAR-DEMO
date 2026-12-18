import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  icon?: ReactNode
  className?: string
}

export function EmptyState({ title, description, actionLabel, onAction, icon, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-border py-16 text-center", className)}>
      <div className="text-text-muted">
        {icon ?? (
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="10" y="16" width="36" height="28" rx="3" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
            <path d="M10 24h36" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
            <circle cx="18" cy="20" r="1.5" fill="currentColor" opacity="0.4" />
            <circle cx="23" cy="20" r="1.5" fill="currentColor" opacity="0.4" />
            <path d="M18 32h20M18 38h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />
          </svg>
        )}
      </div>
      <div>
        <p className="text-sm font-semibold text-text">{title}</p>
        {description && <p className="mt-1 max-w-sm text-sm text-text-muted">{description}</p>}
      </div>
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
