import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Plus } from "lucide-react"
import { useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { StatusBadge } from "@/components/StatusBadge"
import { computeTotals } from "@/lib/gst"
import { exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { PurchaseOrder, PurchaseOrderStatus } from "@/types"
import { PurchaseOrderForm } from "./PurchaseOrderForm"

const STATUS_OPTIONS: PurchaseOrderStatus[] = ["draft", "sent", "acknowledged", "partially_received", "received", "closed", "cancelled"]

interface Row extends PurchaseOrder {
  vendorName: string
  soNumber: string
  value: number
  late: boolean
}

export function PurchaseOrdersListPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const purchaseOrders = useAppStore((s) => s.purchaseOrders)
  const vendors = useAppStore((s) => s.vendors)
  const salesOrders = useAppStore((s) => s.salesOrders)
  const company = useAppStore((s) => s.company)
  const updatePurchaseOrderStatus = useAppStore((s) => s.updatePurchaseOrderStatus)
  const [formOpen, setFormOpen] = useState(searchParams.get("new") === "1")

  const rows: Row[] = useMemo(() => {
    const today = new Date()
    return [...purchaseOrders]
      .sort((a, b) => a.expectedDeliveryDate.localeCompare(b.expectedDeliveryDate))
      .map((po) => ({
        ...po,
        vendorName: vendors.find((v) => v.id === po.vendorId)?.name ?? "—",
        soNumber: salesOrders.find((so) => so.id === po.salesOrderId)?.number ?? "—",
        value: computeTotals(po.items, company.state, company.state).grandTotal,
        late: !["received", "closed", "cancelled"].includes(po.status) && new Date(po.expectedDeliveryDate) < today,
      }))
  }, [purchaseOrders, vendors, salesOrders, company])

  const columns: ColumnDef<Row, unknown>[] = [
    {
      accessorKey: "number",
      header: "PO No.",
      cell: ({ row }) => (
        <button className="font-semibold text-primary hover:underline" onClick={() => navigate(`/purchase/orders/${row.original.id}`)}>
          {row.original.number}
        </button>
      ),
    },
    { accessorKey: "vendorName", header: "Vendor" },
    { accessorKey: "soNumber", header: "Linked SO" },
    { accessorKey: "orderDate", header: "Order Date", cell: ({ row }) => formatDate(row.original.orderDate) },
    {
      accessorKey: "expectedDeliveryDate",
      header: "Expected Delivery",
      cell: ({ row }) => <span className={row.original.late ? "font-medium text-danger" : ""}>{formatDate(row.original.expectedDeliveryDate)}</span>,
    },
    { accessorKey: "value", header: () => <span className="block text-right">Value</span>, cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.value, false)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => navigate(`/purchase/orders/${row.original.id}`)}>View</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Set Status</DropdownMenuLabel>
            {STATUS_OPTIONS.map((status) => (
              <DropdownMenuItem key={status} onSelect={() => updatePurchaseOrderStatus(row.original.id, status)}>
                <StatusBadge status={status} />
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Purchase Orders"
        description="Date-wise tracking of vendor orders — overdue deliveries are highlighted."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" /> New Purchase Order
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search purchase orders..."
        rowClassName={(r) => (r.late ? "border-l-2 border-l-danger group" : "group")}
        onExport={() =>
          exportToExcel(
            "purchase-orders",
            "Purchase Orders",
            rows.map((r) => ({ "PO No.": r.number, Vendor: r.vendorName, "Linked SO": r.soNumber, "Order Date": r.orderDate, "Expected Delivery": r.expectedDeliveryDate, Value: r.value, Status: r.status })),
          )
        }
      />
      <PurchaseOrderForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open && searchParams.get("new")) setSearchParams({}, { replace: true })
        }}
      />
    </div>
  )
}
