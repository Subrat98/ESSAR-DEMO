import { format, subMonths } from "date-fns"
import { Download, FileSpreadsheet } from "lucide-react"
import { type ReactNode, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PageHeader } from "@/components/PageHeader"
import { ageingBucketFor, daysOutstanding } from "@/lib/ageing"
import { exportTableToPDF, exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR } from "@/lib/formatters"
import { invoiceOutstanding } from "@/lib/ledger"
import { useAppStore } from "@/store"
import { useDashboardData } from "@/features/dashboard/useDashboardData"
import { useShallow } from "zustand/react/shallow"

function ReportCard({ title, subtitle, headers, rows, filename, children }: { title: string; subtitle?: string; headers: string[]; rows: (string | number)[][]; filename: string; children?: ReactNode }) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="flex flex-col gap-2 border-b border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-text">{title}</h3>
            {subtitle && <p className="truncate text-xs text-text-muted">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            <Button size="sm" variant="secondary" onClick={() => exportToExcel(filename, title.slice(0, 31), rows.map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i]]))))}>
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </Button>
            <Button size="sm" variant="secondary" onClick={() => exportTableToPDF({ title, subtitle, columns: headers, rows, filename })}>
              <Download className="h-4 w-4" /> PDF
            </Button>
          </div>
        </div>
        {children ?? (
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted text-xs uppercase tracking-wide text-text-muted">
              <tr>
                {headers.map((h, i) => (
                  <th key={h} className={`px-5 py-2.5 ${i === 0 ? "text-left" : "text-right"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t border-border">
                  {row.map((cell, j) => (
                    <td key={j} className={`px-5 py-2.5 ${j === 0 ? "font-medium text-text" : "text-right"}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={headers.length} className="px-5 py-6 text-center text-text-muted">
                    No data for this range.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function ReportsPage() {
  const dash = useDashboardData()
  const quotations = useAppStore((s) => s.quotations)
  const users = useAppStore((s) => s.users)
  const invoices = useAppStore(useShallow((s) => s.invoices.filter((i) => i.type === "tax")))
  const receipts = useAppStore((s) => s.receipts)
  const creditNotes = useAppStore((s) => s.creditNotes)
  const customers = useAppStore((s) => s.customers)
  const purchaseOrders = useAppStore((s) => s.purchaseOrders)
  const vendors = useAppStore((s) => s.vendors)
  const attendance = useAppStore((s) => s.attendance)

  const [from, setFrom] = useState(format(subMonths(new Date(), 3), "yyyy-MM-dd"))
  const [to, setTo] = useState(format(new Date(), "yyyy-MM-dd"))

  const salesPeople = users.filter((u) => u.role === "sales_employee" || u.role === "sales_manager")

  const conversionByEmployee = useMemo(
    () =>
      salesPeople.map((emp) => {
        const own = quotations.filter((q) => q.ownerEmployeeId === emp.id)
        const won = own.filter((q) => q.status === "won").length
        const decided = own.filter((q) => ["won", "lost", "expired"].includes(q.status)).length
        return [emp.name, own.length, won, decided ? `${Math.round((won / decided) * 100)}%` : "—"]
      }),
    [salesPeople, quotations],
  )

  const targetVsActual = dash.employeePerformance.map((e) => [e.name, formatINR(e.target, false), formatINR(e.achieved, false), `${e.pct}%`])

  const ordersByStatusRows = dash.ordersByStatus.map((o) => [o.status.replace("_", " "), o.count])

  const outstandingAgeing = useMemo(() => {
    const buckets: Record<string, number> = { "0-30": 0, "31-60": 0, "61-90": 0, "90+": 0 }
    for (const inv of invoices) {
      const outstanding = invoiceOutstanding(inv, receipts, creditNotes)
      if (outstanding <= 0.5) continue
      const bucket = ageingBucketFor(daysOutstanding(inv.date, new Date()))
      buckets[bucket] += outstanding
    }
    return Object.entries(buckets).map(([label, amount]) => [`${label} days`, formatINR(amount, false)])
  }, [invoices, receipts, creditNotes])

  const paymentsInRange = useMemo(
    () =>
      receipts
        .filter((r) => r.date >= from && r.date <= to)
        .map((r) => [r.number, customers.find((c) => c.id === r.customerId)?.name ?? "—", formatDate(r.date), r.mode, formatINR(r.amount, false)]),
    [receipts, customers, from, to],
  )

  const purchaseDateWise = useMemo(
    () =>
      purchaseOrders
        .filter((po) => po.orderDate >= from && po.orderDate <= to)
        .sort((a, b) => a.orderDate.localeCompare(b.orderDate))
        .map((po) => [po.number, vendors.find((v) => v.id === po.vendorId)?.name ?? "—", formatDate(po.orderDate), formatDate(po.expectedDeliveryDate), po.status.replace("_", " ")]),
    [purchaseOrders, vendors, from, to],
  )

  const vendorWisePurchase = useMemo(() => {
    const totals = new Map<string, number>()
    for (const po of purchaseOrders) {
      if (po.orderDate < from || po.orderDate > to) continue
      totals.set(po.vendorId, (totals.get(po.vendorId) ?? 0) + 1)
    }
    return vendors.map((v) => [v.name, totals.get(v.id) ?? 0]).filter((r) => (r[1] as number) > 0)
  }, [purchaseOrders, vendors, from, to])

  const attendanceReport = useMemo(() => {
    const monthKey = to.slice(0, 7)
    return users
      .filter((u) => u.active)
      .map((u) => {
        const recs = attendance.filter((a) => a.employeeId === u.id && a.date.startsWith(monthKey))
        return [u.name, recs.filter((r) => r.status === "present").length, recs.filter((r) => r.status === "absent").length, recs.filter((r) => r.status === "leave").length]
      })
  }, [users, attendance, to])

  return (
    <div>
      <PageHeader title="Reports Centre" description="Every report in one place — filter by date range, employee, customer, vendor or status, then export." />

      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-end gap-4 py-4">
          <div className="flex flex-col gap-1.5">
            <Label>From</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>To</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <p className="pb-2 text-xs text-text-muted">Applies to Payments, Purchase and Attendance reports below.</p>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-6">
        <ReportCard title="Monthly Sales" subtitle="Last 12 months, from Tax Invoices" headers={["Month", "Sales Value"]} rows={dash.monthlySales.map((m) => [m.month, formatINR(m.value, false)])} filename="monthly-sales" />
        <ReportCard title="Quotation → Order Conversion" subtitle="By sales employee" headers={["Employee", "Quotations", "Won", "Conversion %"]} rows={conversionByEmployee} filename="conversion-report" />
        <ReportCard title="Target vs Achievement" subtitle="Current month" headers={["Employee", "Target", "Achieved", "% Achieved"]} rows={targetVsActual} filename="target-vs-actual" />
        <ReportCard title="Orders by Status" headers={["Status", "Count"]} rows={ordersByStatusRows} filename="orders-by-status" />
        <ReportCard title="Outstanding / Ageing" subtitle="All customers, bucketed by days outstanding" headers={["Bucket", "Outstanding"]} rows={outstandingAgeing} filename="outstanding-ageing" />
        <ReportCard title="Payments Received" subtitle={`${formatDate(from)} – ${formatDate(to)}`} headers={["Receipt No.", "Customer", "Date", "Mode", "Amount"]} rows={paymentsInRange} filename="payments-received" />
        <ReportCard title="Purchase — Date-wise" subtitle={`${formatDate(from)} – ${formatDate(to)}`} headers={["PO No.", "Vendor", "Order Date", "Expected Delivery", "Status"]} rows={purchaseDateWise} filename="purchase-date-wise" />
        <ReportCard title="Purchase — Vendor-wise" subtitle={`${formatDate(from)} – ${formatDate(to)}, order count`} headers={["Vendor", "Orders"]} rows={vendorWisePurchase} filename="purchase-vendor-wise" />
        <ReportCard
          title="Supplier Pending Orders"
          subtitle="Not yet received — overdue in red"
          headers={["PO No.", "Vendor", "Expected Delivery"]}
          rows={dash.pendingSupplierOrders.map((p) => [p.number, p.vendor, formatDate(p.expectedDeliveryDate)])}
          filename="supplier-pending-orders"
        >
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted text-xs uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-5 py-2.5 text-left">PO No.</th>
                <th className="px-5 py-2.5 text-left">Vendor</th>
                <th className="px-5 py-2.5 text-right">Expected Delivery</th>
              </tr>
            </thead>
            <tbody>
              {dash.pendingSupplierOrders.map((p) => (
                <tr key={p.id} className={`border-t border-border ${p.late ? "border-l-2 border-l-danger" : ""}`}>
                  <td className="px-5 py-2.5 font-medium">{p.number}</td>
                  <td className="px-5 py-2.5">{p.vendor}</td>
                  <td className={`px-5 py-2.5 text-right ${p.late ? "font-medium text-danger" : ""}`}>{formatDate(p.expectedDeliveryDate)}</td>
                </tr>
              ))}
              {dash.pendingSupplierOrders.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-6 text-center text-text-muted">
                    Nothing pending.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </ReportCard>
        <ReportCard title="Attendance" subtitle={`Month of ${formatDate(to)}`} headers={["Employee", "Present", "Absent", "Leave"]} rows={attendanceReport} filename="attendance-report" />
      </div>
    </div>
  )
}
