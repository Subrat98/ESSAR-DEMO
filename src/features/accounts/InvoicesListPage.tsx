import type { ColumnDef } from "@tanstack/react-table"
import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { StatusBadge } from "@/components/StatusBadge"
import { exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR } from "@/lib/formatters"
import { isOwnScopeRole } from "@/lib/permissions"
import { useAppStore } from "@/store"
import type { Invoice } from "@/types"

interface Row extends Invoice {
  customerName: string
  soNumber: string
}

export function InvoicesListPage() {
  const navigate = useNavigate()
  const invoices = useAppStore((s) => s.invoices)
  const customers = useAppStore((s) => s.customers)
  const salesOrders = useAppStore((s) => s.salesOrders)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))

  const rows: Row[] = useMemo(() => {
    let scoped = invoices
    if (currentUser && isOwnScopeRole(currentUser.role)) {
      const ownSoIds = new Set(salesOrders.filter((so) => so.ownerEmployeeId === currentUser.id).map((so) => so.id))
      scoped = invoices.filter((inv) => ownSoIds.has(inv.salesOrderId))
    }
    return scoped.map((inv) => ({
      ...inv,
      customerName: customers.find((c) => c.id === inv.customerId)?.name ?? "—",
      soNumber: salesOrders.find((so) => so.id === inv.salesOrderId)?.number ?? "—",
    }))
  }, [invoices, customers, salesOrders, currentUser])

  const columns: ColumnDef<Row, unknown>[] = [
    {
      accessorKey: "number",
      header: "Invoice No.",
      cell: ({ row }) => (
        <button className="font-semibold text-primary hover:underline" onClick={() => navigate(`/accounts/invoices/${row.original.id}`)}>
          {row.original.number}
        </button>
      ),
    },
    { accessorKey: "type", header: "Type", cell: ({ row }) => (row.original.type === "proforma" ? "Proforma" : "Tax Invoice") },
    { accessorKey: "customerName", header: "Customer" },
    { accessorKey: "soNumber", header: "Sales Order" },
    { accessorKey: "date", header: "Date", cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: "dueDate", header: "Due Date", cell: ({ row }) => formatDate(row.original.dueDate) },
    {
      id: "value",
      header: () => <span className="block text-right">Value</span>,
      cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.totals.grandTotal, false)}</span>,
    },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  return (
    <div>
      <PageHeader title="Invoices" description="Proforma and Tax invoices, generated from Sales Orders — never entered by hand." />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search invoices..."
        onExport={() =>
          exportToExcel(
            "invoices",
            "Invoices",
            rows.map((r) => ({ "Invoice No.": r.number, Type: r.type, Customer: r.customerName, SO: r.soNumber, Date: r.date, "Due Date": r.dueDate, Value: r.totals.grandTotal, Status: r.status })),
          )
        }
      />
    </div>
  )
}
