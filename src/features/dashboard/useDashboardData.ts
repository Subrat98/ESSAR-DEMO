import { useMemo } from "react"
import { computeTotals } from "@/lib/gst"
import { buildLedgerEntries, outstandingBalance } from "@/lib/ledger"
import { isOwnScopeRole } from "@/lib/permissions"
import { useAppStore } from "@/store"
import type { MaterialStatus, PurchaseOrderStatus } from "@/types"

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function monthKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}`
}

export function useDashboardData() {
  const quotations = useAppStore((s) => s.quotations)
  const salesOrders = useAppStore((s) => s.salesOrders)
  const salesTargets = useAppStore((s) => s.salesTargets)
  const invoices = useAppStore((s) => s.invoices)
  const receipts = useAppStore((s) => s.receipts)
  const creditNotes = useAppStore((s) => s.creditNotes)
  const purchaseOrders = useAppStore((s) => s.purchaseOrders)
  const customers = useAppStore((s) => s.customers)
  const vendors = useAppStore((s) => s.vendors)
  const users = useAppStore((s) => s.users)
  const attendance = useAppStore((s) => s.attendance)
  const company = useAppStore((s) => s.company)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))

  return useMemo(() => {
    const today = new Date()
    const scoped = currentUser ? isOwnScopeRole(currentUser.role) : false
    const scopeOwner = (ownerId: string) => !scoped || ownerId === currentUser?.id

    const taxInvoices = invoices.filter((i) => i.type === "tax")

    // --- Monthly sales (last 12 months), from tax invoice totals, + same-month-last-year line ---
    const months: { key: string; label: string; date: Date }[] = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1)
      months.push({ key: monthKey(d), label: `${MONTH_LABELS[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`, date: d })
    }
    const salesByMonthKey = new Map<string, number>()
    for (const inv of taxInvoices) {
      if (scoped) {
        const so = salesOrders.find((s) => s.id === inv.salesOrderId)
        if (!so || !scopeOwner(so.ownerEmployeeId)) continue
      }
      const d = new Date(inv.date)
      const key = monthKey(d)
      salesByMonthKey.set(key, (salesByMonthKey.get(key) ?? 0) + inv.totals.grandTotal)
    }
    const monthlySales = months.map((m) => ({ month: m.label, value: Math.round(salesByMonthKey.get(m.key) ?? 0) }))
    const lastYearSales = months.map((m) => {
      const lastYearDate = new Date(m.date.getFullYear() - 1, m.date.getMonth(), 1)
      return Math.round(salesByMonthKey.get(monthKey(lastYearDate)) ?? 0)
    })
    const totalSalesThisMonth = monthlySales[monthlySales.length - 1]?.value ?? 0
    const totalSalesLastMonth = monthlySales[monthlySales.length - 2]?.value ?? 0
    const salesTrend = totalSalesLastMonth ? ((totalSalesThisMonth - totalSalesLastMonth) / totalSalesLastMonth) * 100 : 0
    const totalSalesYear = monthlySales.reduce((s, m) => s + m.value, 0)

    // --- Employee performance (sales + sales manager) ---
    const salesPeople = users.filter((u) => u.role === "sales_employee" || u.role === "sales_manager")
    const thisMonth = today.getMonth() + 1
    const thisYear = today.getFullYear()
    const employeePerformance = salesPeople
      .filter((u) => scopeOwner(u.id))
      .map((emp) => {
        const target = salesTargets.find((t) => t.employeeId === emp.id && t.year === thisYear && t.month === thisMonth)
        const achieved = taxInvoices
          .filter((inv) => {
            const so = salesOrders.find((s) => s.id === inv.salesOrderId)
            if (!so || so.ownerEmployeeId !== emp.id) return false
            const d = new Date(inv.date)
            return d.getFullYear() === thisYear && d.getMonth() + 1 === thisMonth
          })
          .reduce((sum, inv) => sum + inv.totals.grandTotal, 0)
        const targetAmount = target?.targetAmount ?? 0
        return { name: emp.name.split(" ")[0], achieved: Math.round(achieved), target: Math.round(targetAmount), pct: targetAmount ? Math.round((achieved / targetAmount) * 100) : 0 }
      })

    // --- Orders by status (Sales Orders) ---
    const scopedSOs = salesOrders.filter((so) => scopeOwner(so.ownerEmployeeId))
    const statusOrder: MaterialStatus[] = ["order_placed", "under_process", "material_ready", "dispatched"]
    const ordersByStatus = statusOrder.map((status) => ({ status, count: scopedSOs.filter((so) => so.materialStatus === status).length }))

    // --- Invoicing summary ---
    const scopedInvoices = taxInvoices.filter((inv) => {
      const so = salesOrders.find((s) => s.id === inv.salesOrderId)
      return so && scopeOwner(so.ownerEmployeeId)
    })
    const invoiceCount = scopedInvoices.length
    const invoiceValue = scopedInvoices.reduce((s, i) => s + i.totals.grandTotal, 0)

    // --- Payments received / pending / overdue (not scoped — accounts-wide) ---
    const paidValue = scopedInvoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.totals.grandTotal, 0)
    const pendingValue = scopedInvoices.filter((i) => i.status === "unpaid" || i.status === "partially_paid").reduce((s, i) => s + i.totals.grandTotal, 0)
    const overdueValue = scopedInvoices.filter((i) => i.status === "overdue").reduce((s, i) => s + i.totals.grandTotal, 0)

    const paymentsByMonth = months.map((m) => {
      const monthReceipts = receipts.filter((r) => monthKey(new Date(r.date)) === m.key)
      return { month: m.label, received: Math.round(monthReceipts.reduce((s, r) => s + r.amount, 0)) }
    })

    // --- Outstanding top 10 customers ---
    const outstandingByCustomer = customers
      .map((c) => {
        const entries = buildLedgerEntries(c.id, invoices, creditNotes, receipts)
        return { customer: c.name, outstanding: Math.round(outstandingBalance(entries)) }
      })
      .filter((c) => c.outstanding > 0)
      .sort((a, b) => b.outstanding - a.outstanding)
      .slice(0, 10)
    const totalOutstanding = customers.reduce((sum, c) => sum + outstandingBalance(buildLedgerEntries(c.id, invoices, creditNotes, receipts)), 0)

    // --- Purchase summary ---
    const purchaseValue = purchaseOrders.reduce((sum, po) => sum + computeTotals(po.items, company.state, company.state).grandTotal, 0)
    const poStatusCounts: Record<PurchaseOrderStatus, number> = {
      draft: 0, sent: 0, acknowledged: 0, partially_received: 0, received: 0, closed: 0, cancelled: 0,
    }
    for (const po of purchaseOrders) poStatusCounts[po.status]++

    // --- Pending supplier orders ---
    const pendingSupplierOrders = purchaseOrders
      .filter((po) => !["received", "closed", "cancelled"].includes(po.status))
      .map((po) => ({
        number: po.number,
        vendor: vendors.find((v) => v.id === po.vendorId)?.name ?? "Vendor",
        expectedDeliveryDate: po.expectedDeliveryDate,
        late: new Date(po.expectedDeliveryDate) < today,
        id: po.id,
      }))
      .sort((a, b) => a.expectedDeliveryDate.localeCompare(b.expectedDeliveryDate))
      .slice(0, 8)

    // --- GST summary (output vs input), last 6 months ---
    const gstMonths = months.slice(-6)
    const gstSummary = gstMonths.map((m) => {
      const outputGst = taxInvoices
        .filter((i) => monthKey(new Date(i.date)) === m.key)
        .reduce((s, i) => s + i.totals.cgst + i.totals.sgst + i.totals.igst, 0)
      const inputGst = purchaseOrders
        .filter((po) => monthKey(new Date(po.orderDate)) === m.key)
        .reduce((s, po) => s + computeTotals(po.items, company.state, company.state).cgst + computeTotals(po.items, company.state, company.state).sgst, 0)
      return { month: m.label, output: Math.round(outputGst), input: Math.round(inputGst) }
    })

    // --- Attendance today + monthly % ---
    // Local calendar date, not toISOString()'s UTC conversion — in a positive UTC-offset
    // timezone (e.g. IST), slicing toISOString() can roll back to the previous day.
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`
    const todayRecords = attendance.filter((a) => a.date === todayStr)
    const attendanceToday = {
      present: todayRecords.filter((a) => a.status === "present" || a.status === "wfh").length,
      absent: todayRecords.filter((a) => a.status === "absent").length,
      leave: todayRecords.filter((a) => a.status === "leave" || a.status === "half_day").length,
    }
    const monthRecords = attendance.filter((a) => a.date.startsWith(todayStr.slice(0, 7)))
    const presentDays = monthRecords.filter((a) => a.status === "present" || a.status === "wfh").length
    const attendancePct = monthRecords.length ? Math.round((presentDays / monthRecords.length) * 100) : 0

    // --- Quotation conversion (for KPI context) ---
    const scopedQuotations = quotations.filter((q) => scopeOwner(q.ownerEmployeeId))
    const wonCount = scopedQuotations.filter((q) => q.status === "won").length
    const decidedCount = scopedQuotations.filter((q) => ["won", "lost", "expired"].includes(q.status)).length
    const conversionPct = decidedCount ? Math.round((wonCount / decidedCount) * 100) : 0

    return {
      monthlySales,
      lastYearSales,
      salesTrend,
      totalSalesThisMonth,
      totalSalesYear,
      employeePerformance,
      ordersByStatus,
      scopedSOCount: scopedSOs.length,
      invoiceCount,
      invoiceValue,
      paidValue,
      pendingValue,
      overdueValue,
      paymentsByMonth,
      outstandingByCustomer,
      totalOutstanding,
      purchaseValue,
      poStatusCounts,
      pendingSupplierOrders,
      gstSummary,
      attendanceToday,
      attendancePct,
      conversionPct,
      scopedQuotationCount: scopedQuotations.length,
    }
  }, [quotations, salesOrders, salesTargets, invoices, receipts, creditNotes, purchaseOrders, customers, vendors, users, attendance, company, currentUser])
}
