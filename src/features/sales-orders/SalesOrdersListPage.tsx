import type { ColumnDef } from "@tanstack/react-table"
import { Plus } from "lucide-react"
import { useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { StatusBadge } from "@/components/StatusBadge"
import { exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR } from "@/lib/formatters"
import { isOwnScopeRole } from "@/lib/permissions"
import { useAppStore } from "@/store"
import type { SalesOrder } from "@/types"
import { SalesOrderForm } from "./SalesOrderForm"

interface Row extends SalesOrder {
  customerName: string
  employeeName: string
}

export function SalesOrdersListPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const salesOrders = useAppStore((s) => s.salesOrders)
  const customers = useAppStore((s) => s.customers)
  const users = useAppStore((s) => s.users)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const [formOpen, setFormOpen] = useState(searchParams.get("new") === "1")

  const rows: Row[] = useMemo(() => {
    const scoped = currentUser && isOwnScopeRole(currentUser.role) ? salesOrders.filter((so) => so.ownerEmployeeId === currentUser.id) : salesOrders
    return scoped.map((so) => ({
      ...so,
      customerName: customers.find((c) => c.id === so.customerId)?.name ?? "—",
      employeeName: users.find((u) => u.id === so.ownerEmployeeId)?.name ?? "—",
    }))
  }, [salesOrders, customers, users, currentUser])

  const columns: ColumnDef<Row, unknown>[] = [
    {
      accessorKey: "number",
      header: "SO No.",
      cell: ({ row }) => (
        <button className="font-semibold text-primary hover:underline" onClick={() => navigate(`/sales-orders/${row.original.id}`)}>
          {row.original.number}
        </button>
      ),
    },
    { accessorKey: "customerName", header: "Customer" },
    { accessorKey: "customerPoNumber", header: "Customer PO No." },
    { accessorKey: "expectedDeliveryDate", header: "Expected Delivery", cell: ({ row }) => formatDate(row.original.expectedDeliveryDate) },
    { accessorKey: "employeeName", header: "Owner" },
    {
      accessorKey: "customerPoValue",
      header: () => <span className="block text-right">Value</span>,
      cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.customerPoValue, false)}</span>,
    },
    { accessorKey: "materialStatus", header: "Material Status", cell: ({ row }) => <StatusBadge status={row.original.materialStatus} /> },
  ]

  return (
    <div>
      <PageHeader
        title="Sales Orders"
        description="Track each customer order from PO receipt to dispatch — one Sales Order Number links everything."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" />
            New Sales Order
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search Sales Orders..."
        onExport={() =>
          exportToExcel(
            "sales-orders",
            "Sales Orders",
            rows.map((r) => ({
              "SO No.": r.number,
              Customer: r.customerName,
              "Customer PO No.": r.customerPoNumber,
              "Expected Delivery": r.expectedDeliveryDate,
              Owner: r.employeeName,
              Value: r.customerPoValue,
              Status: r.materialStatus,
            })),
          )
        }
      />
      <SalesOrderForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open && searchParams.get("new")) setSearchParams({}, { replace: true })
        }}
      />
    </div>
  )
}
