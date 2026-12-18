import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { formatINR, formatINRCompact } from "@/lib/formatters"

const AXIS_STYLE = { fontSize: 11, fill: "var(--color-text-muted)" }

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-[8px] border border-border bg-surface px-3 py-2 text-xs shadow-[var(--shadow-popover)]">
      <p className="mb-1 font-medium text-text">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-1.5 text-text-muted">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
          {p.name}: <span className="font-medium text-text">{formatINR(p.value, false)}</span>
        </p>
      ))}
    </div>
  )
}

export function SalesTrendChart({ data, lastYear }: { data: { month: string; value: number }[]; lastYear: number[] }) {
  const merged = data.map((d, i) => ({ ...d, lastYear: lastYear[i] }))
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={merged} margin={{ left: 4, right: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis dataKey="month" tick={AXIS_STYLE} axisLine={{ stroke: "var(--color-border)" }} tickLine={false} />
        <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} tickFormatter={(v) => formatINRCompact(v)} width={68} />
        <Tooltip content={<ChartTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
        <Bar dataKey="value" name="This year" radius={[6, 6, 0, 0]} maxBarSize={22}>
          {merged.map((_, i) => (
            <Cell key={i} fill={i === merged.length - 1 ? "var(--color-primary)" : "var(--color-accent)"} />
          ))}
        </Bar>
        <Line dataKey="lastYear" name="Same month last year" stroke="var(--color-text-muted)" strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

export function GstTrendChart({ data }: { data: { month: string; output: number; input: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <ComposedChart data={data} margin={{ left: 4, right: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis dataKey="month" tick={AXIS_STYLE} axisLine={{ stroke: "var(--color-border)" }} tickLine={false} />
        <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} tickFormatter={(v) => formatINRCompact(v)} width={68} />
        <Tooltip content={<ChartTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
        <Bar dataKey="output" name="Output GST (Sales)" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} maxBarSize={18} />
        <Bar dataKey="input" name="Input GST (Purchase)" fill="var(--color-chart-3)" radius={[6, 6, 0, 0]} maxBarSize={18} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

export function EmployeePerformanceChart({ data }: { data: { name: string; achieved: number; target: number; pct: number }[] }) {
  return (
    <div className="flex flex-col gap-4">
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={data} margin={{ left: 4, right: 8 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis dataKey="name" tick={AXIS_STYLE} axisLine={{ stroke: "var(--color-border)" }} tickLine={false} />
          <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} tickFormatter={(v) => formatINRCompact(v)} width={68} />
          <Tooltip content={<ChartTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
          <Bar dataKey="achieved" name="Achieved (this month)" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} maxBarSize={20} />
          <Bar dataKey="target" name="Target" fill="var(--color-chart-6)" radius={[6, 6, 0, 0]} maxBarSize={20} />
        </ComposedChart>
      </ResponsiveContainer>
      <div className="flex flex-col gap-2">
        {data.map((e) => (
          <div key={e.name} className="flex items-center gap-3 text-sm">
            <span className="w-16 shrink-0 text-text-muted">{e.name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${Math.min(100, e.pct)}%`, backgroundColor: e.pct >= 100 ? "var(--color-success)" : "var(--color-accent)" }}
              />
            </div>
            <span className="w-10 shrink-0 text-right text-xs font-medium text-text">{e.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Ranked horizontal bars — the skill's default for part-to-whole comparison (never a donut). */
export function RankedBarList({
  data,
  valueFormat = (v: number) => v.toLocaleString("en-IN"),
}: {
  data: { label: string; value: number; highlight?: boolean }[]
  valueFormat?: (v: number) => string
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex flex-col gap-2.5">
      {data.map((d) => (
        <div key={d.label} className="flex items-center gap-3 text-sm">
          <span className="w-32 shrink-0 truncate text-text-muted">{d.label}</span>
          <div className="h-5 flex-1 overflow-hidden rounded-[4px] bg-surface-muted">
            <div
              className="h-full rounded-[4px]"
              style={{
                width: `${(d.value / max) * 100}%`,
                backgroundColor: d.highlight ? "var(--color-danger)" : "var(--color-chart-1)",
              }}
            />
          </div>
          <span className="w-20 shrink-0 text-right text-xs font-medium text-text">{valueFormat(d.value)}</span>
        </div>
      ))}
    </div>
  )
}

/** Tall segmented bar — one whole split into parts, standing alone (Paid / Pending / Overdue). */
export function SegmentedBar({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, seg) => s + seg.value, 0) || 1
  return (
    <div>
      <div className="flex h-7 w-full gap-0.5 overflow-hidden rounded-[6px]">
        {segments.map((seg) =>
          seg.value > 0 ? (
            <div
              key={seg.label}
              className="flex items-center justify-center text-[11px] font-medium text-white"
              style={{ width: `${(seg.value / total) * 100}%`, backgroundColor: seg.color }}
              title={`${seg.label}: ${formatINR(seg.value, false)}`}
            >
              {(seg.value / total) * 100 >= 14 ? `${Math.round((seg.value / total) * 100)}%` : ""}
            </div>
          ) : null,
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {segments.map((seg) => (
          <span key={seg.label} className="flex items-center gap-1.5 text-xs text-text-muted">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seg.color }} />
            {seg.label}: <span className="font-medium text-text">{formatINR(seg.value, false)}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function Meter({ label, value, max, color = "var(--color-primary)" }: { label: string; value: number; max: number; color?: string }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="text-text-muted">{label}</span>
        <span className="font-medium text-text">{pct}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-primary-soft">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  )
}
