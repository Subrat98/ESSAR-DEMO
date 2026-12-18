import { useMemo } from "react"
import { useAppStore } from "@/store"
import { isOwnScopeRole } from "@/lib/permissions"

export interface AlertItem {
  id: string
  kind: "overdue" | "po_late" | "quotation_expiring"
  title: string
  subtitle: string
  href: string
}

export function useAlerts(): AlertItem[] {
  const invoices = useAppStore((s) => s.invoices)
  const purchaseOrders = useAppStore((s) => s.purchaseOrders)
  const quotations = useAppStore((s) => s.quotations)
  const customers = useAppStore((s) => s.customers)
  const vendors = useAppStore((s) => s.vendors)
  const currentUserId = useAppStore((s) => s.currentUserId)
  const users = useAppStore((s) => s.users)

  return useMemo(() => {
    const today = new Date()
    const in7Days = new Date(today.getTime() + 7 * 86400000)
    const currentUser = users.find((u) => u.id === currentUserId)
    const scoped = currentUser ? isOwnScopeRole(currentUser.role) : false

    const alerts: AlertItem[] = []

    for (const inv of invoices) {
      if (inv.type !== "tax" || inv.status !== "overdue") continue
      const customer = customers.find((c) => c.id === inv.customerId)
      alerts.push({
        id: `inv-${inv.id}`,
        kind: "overdue",
        title: `${inv.number} overdue`,
        subtitle: customer?.name ?? "Customer",
        href: `/accounts/invoices/${inv.id}`,
      })
    }

    for (const po of purchaseOrders) {
      if (["received", "closed", "cancelled"].includes(po.status)) continue
      if (new Date(po.expectedDeliveryDate) >= today) continue
      const vendor = vendors.find((v) => v.id === po.vendorId)
      alerts.push({
        id: `po-${po.id}`,
        kind: "po_late",
        title: `${po.number} past expected delivery`,
        subtitle: vendor?.name ?? "Vendor",
        href: `/purchase/orders/${po.id}`,
      })
    }

    for (const q of quotations) {
      if (!["sent", "negotiation"].includes(q.status)) continue
      if (scoped && q.ownerEmployeeId !== currentUserId) continue
      const validTill = new Date(q.validTill)
      if (validTill < today || validTill > in7Days) continue
      const customer = customers.find((c) => c.id === q.customerId)
      alerts.push({
        id: `quo-${q.id}`,
        kind: "quotation_expiring",
        title: `${q.number} expires soon`,
        subtitle: customer?.name ?? "Customer",
        href: `/sales/quotations/${q.id}`,
      })
    }

    return alerts.sort((a, b) => a.kind.localeCompare(b.kind))
  }, [invoices, purchaseOrders, quotations, customers, vendors, currentUserId, users])
}
