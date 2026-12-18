import { Target, TrendingUp } from "lucide-react"
import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { KpiCard } from "@/components/KpiCard"
import { PageHeader } from "@/components/PageHeader"
import { sectionBorder, SectionTitle } from "@/components/SectionHeading"
import { EmployeePerformanceChart } from "@/features/dashboard/charts"
import { useDashboardData } from "@/features/dashboard/useDashboardData"
import { formatINRCompact } from "@/lib/formatters"
import { canEditSalesTargets } from "@/lib/permissions"
import { useAppStore } from "@/store"
import { useShallow } from "zustand/react/shallow"

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function SalesTargetsPage() {
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const salesPeople = useAppStore(useShallow((s) => s.users.filter((u) => u.role === "sales_employee" || u.role === "sales_manager")))
  const salesTargets = useAppStore((s) => s.salesTargets)
  const upsertSalesTarget = useAppStore((s) => s.upsertSalesTarget)
  const dashboard = useDashboardData()
  const [year, setYear] = useState(new Date().getFullYear())
  const canEdit = currentUser ? canEditSalesTargets(currentUser.role) : false

  const years = useMemo(() => {
    const thisYear = new Date().getFullYear()
    return [thisYear - 1, thisYear, thisYear + 1]
  }, [])

  const people = currentUser?.role === "sales_employee" ? salesPeople.filter((u) => u.id === currentUser.id) : salesPeople

  const monthTotals = useMemo(() => {
    const target = dashboard.employeePerformance.reduce((sum, e) => sum + e.target, 0)
    const achieved = dashboard.employeePerformance.reduce((sum, e) => sum + e.achieved, 0)
    const pct = target ? Math.round((achieved / target) * 100) : 0
    return { target, achieved, pct }
  }, [dashboard.employeePerformance])

  return (
    <div>
      <PageHeader
        title="Sales Targets"
        description="Set and track monthly and yearly sales targets per employee."
        filters={
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="This Month — Target" value={monthTotals.target} format={(n) => formatINRCompact(n)} icon={Target} color="primary" />
        <KpiCard label="This Month — Achieved" value={monthTotals.achieved} format={(n) => formatINRCompact(n)} icon={TrendingUp} color="success" />
        <KpiCard label="Achievement" value={monthTotals.pct} format={(n) => `${n}%`} icon={TrendingUp} color={monthTotals.pct >= 100 ? "success" : "warning"} />
      </div>

      <Card className="mb-6" style={sectionBorder("primary")}>
        <CardHeader className="pb-3">
          <SectionTitle icon={Target} color="primary">Monthly Targets by Employee</SectionTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted">
              <tr className="text-left text-xs font-medium uppercase tracking-wide text-text-muted">
                <th className="min-w-[140px] px-4 py-3">Employee</th>
                {MONTHS.map((m) => (
                  <th key={m} className="min-w-[90px] px-2 py-3 text-right">
                    {m}
                  </th>
                ))}
                <th className="min-w-[110px] px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {people.map((emp) => {
                const rowTargets = MONTHS.map((_, i) => salesTargets.find((t) => t.employeeId === emp.id && t.year === year && t.month === i + 1)?.targetAmount ?? 0)
                const total = rowTargets.reduce((a, b) => a + b, 0)
                return (
                  <tr key={emp.id} className="border-t border-border">
                    <td className="px-4 py-2 font-medium text-text">{emp.name}</td>
                    {rowTargets.map((val, i) => (
                      <td key={i} className="px-2 py-2">
                        <Input
                          type="number"
                          disabled={!canEdit}
                          defaultValue={val || ""}
                          placeholder="0"
                          className="h-8 w-full text-right text-xs"
                          onBlur={(e) => {
                            const amount = Number(e.target.value) || 0
                            if (amount !== val) upsertSalesTarget(emp.id, year, i + 1, amount)
                          }}
                        />
                      </td>
                    ))}
                    <td className="px-4 py-2 text-right font-semibold text-text">{formatINRCompact(total)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {dashboard.employeePerformance.length > 0 && (
        <Card style={sectionBorder("accent")}>
          <CardHeader>
            <SectionTitle icon={TrendingUp} color="accent">This Month — Achievement vs Target</SectionTitle>
          </CardHeader>
          <CardContent>
            <EmployeePerformanceChart data={dashboard.employeePerformance} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
