import { motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import { TrendingDown, TrendingUp } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer } from "recharts"
import { useCountUp } from "./useCountUp"
import { cn } from "@/lib/utils"

interface KpiCardProps {
  label: string
  value: number
  format?: (n: number) => string
  icon: LucideIcon
  color?: "primary" | "accent" | "success" | "warning" | "danger" | "info"
  trend?: number
  trendLabel?: string
  sparkline?: number[]
  onClick?: () => void
  className?: string
}

const COLOR_CLASSES: Record<NonNullable<KpiCardProps["color"]>, string> = {
  primary: "bg-primary-soft text-primary",
  accent: "bg-accent/15 text-accent",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
}

const TOP_ACCENT_VARS: Record<NonNullable<KpiCardProps["color"]>, string> = {
  primary: "var(--color-primary)",
  accent: "var(--color-accent)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
  info: "var(--color-info)",
}

export function KpiCard({
  label,
  value,
  format = (n) => n.toLocaleString("en-IN"),
  icon: Icon,
  color = "primary",
  trend,
  trendLabel,
  sparkline,
  onClick,
  className,
}: KpiCardProps) {
  const animated = useCountUp(value)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      whileHover={onClick ? { y: -2 } : undefined}
      onClick={onClick}
      style={{ borderTop: `3px solid ${TOP_ACCENT_VARS[color]}` }}
      className={cn(
        "rounded-[var(--radius-card)] border-x border-b border-border bg-surface p-5 shadow-[var(--shadow-soft)] transition-shadow",
        onClick && "cursor-pointer hover:shadow-[var(--shadow-soft-hover)]",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div className={cn("flex h-10 w-10 items-center justify-center rounded-[10px]", COLOR_CLASSES[color])}>
          <Icon className="h-5 w-5" />
        </div>
        {trend !== undefined && (
          <span
            className={cn(
              "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
              trend >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
            )}
          >
            {trend >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {Math.abs(trend).toFixed(1)}%
          </span>
        )}
      </div>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-text-muted">{label}</p>
      <p className="mt-1 text-[28px] font-bold leading-tight text-text" style={{ fontVariantNumeric: "normal" }}>{format(animated)}</p>
      {trendLabel && <p className="mt-0.5 text-xs text-text-muted">{trendLabel}</p>}
      {sparkline && sparkline.length > 1 && (
        <div className="mt-2 h-9 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkline.map((v, i) => ({ i, v }))}>
              <defs>
                <linearGradient id={`spark-${label.replace(/\s+/g, "")}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke="var(--color-primary)"
                strokeWidth={1.5}
                fill={`url(#spark-${label.replace(/\s+/g, "")})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  )
}
