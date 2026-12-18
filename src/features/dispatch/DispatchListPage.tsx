import type { ColumnDef } from "@tanstack/react-table"
import { PackageCheck, Truck } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DataTable } from "@/components/DataTable"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { exportToExcel } from "@/lib/exporters"
import { formatDate } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { Dispatch, SalesOrder } from "@/types"
import { DispatchForm } from "./DispatchForm"

export function DispatchListPage() {
  const navigate = useNavigate()
  const salesOrders = useAppStore((s) => s.salesOrders)
  const dispatches = useAppStore((s) => s.dispatches)
  const customers = useAppStore((s) => s.customers)
  const [dispatchFor, setDispatchFor] = useState<SalesOrder | undefined>()

  const materialReady = salesOrders.filter((so) => so.materialStatus === "material_ready")

  interface Row extends Dispatch {
    soNumber: string
    customerName: string
  }
  const rows: Row[] = dispatches
    .map((d) => {
      const so = salesOrders.find((s) => s.id === d.salesOrderId)
      return { ...d, soNumber: so?.number ?? "—", customerName: customers.find((c) => c.id === so?.customerId)?.name ?? "—" }
    })
    .sort((a, b) => b.dispatchDate.localeCompare(a.dispatchDate))

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "number", header: "Dispatch No." },
    {
      accessorKey: "soNumber",
      header: "Sales Order",
      cell: ({ row }) => (
        <button className="font-medium text-primary hover:underline" onClick={() => navigate(`/sales-orders/${row.original.salesOrderId}`)}>
          {row.original.soNumber}
        </button>
      ),
    },
    { accessorKey: "customerName", header: "Customer" },
    { accessorKey: "dispatchDate", header: "Date", cell: ({ row }) => formatDate(row.original.dispatchDate) },
    { accessorKey: "transporter", header: "Transporter" },
    { accessorKey: "lrNumber", header: "LR / Docket No." },
    { accessorKey: "vehicleNumber", header: "Vehicle No." },
    { accessorKey: "partial", header: "Type", cell: ({ row }) => <Badge variant={row.original.partial ? "warning" : "success"}>{row.original.partial ? "Partial" : "Full"}</Badge> },
  ]

  return (
    <div>
      <PageHeader title="Dispatch" description="Create delivery challans for material-ready orders and track dispatch history." />

      <Card className="mb-6">
        <CardContent className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-5 py-3">
            <PackageCheck className="h-4 w-4 text-success" />
            <h3 className="text-sm font-semibold text-text">Material Ready — Awaiting Dispatch</h3>
            <Badge variant="neutral">{materialReady.length}</Badge>
          </div>
          {materialReady.length === 0 ? (
            <EmptyState title="Nothing awaiting dispatch" description="Sales Orders marked Material Ready will appear here." className="border-0" />
          ) : (
            <div className="divide-y divide-border">
              {materialReady.map((so) => {
                const customer = customers.find((c) => c.id === so.customerId)
                return (
                  <div key={so.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <button className="truncate font-semibold text-primary hover:underline" onClick={() => navigate(`/sales-orders/${so.id}`)}>
                        {so.number}
                      </button>
                      <p className="truncate text-xs text-text-muted">{customer?.name}</p>
                    </div>
                    <Button size="sm" className="shrink-0 self-start sm:self-auto" onClick={() => setDispatchFor(so)}>
                      <Truck className="h-4 w-4" /> Create Dispatch
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <h3 className="mb-3 text-sm font-semibold text-text">Dispatch History</h3>
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search dispatches..."
        onExport={() =>
          exportToExcel(
            "dispatches",
            "Dispatches",
            rows.map((r) => ({ "Dispatch No.": r.number, SO: r.soNumber, Customer: r.customerName, Date: r.dispatchDate, Transporter: r.transporter, LR: r.lrNumber, Vehicle: r.vehicleNumber, Type: r.partial ? "Partial" : "Full" })),
          )
        }
      />

      {dispatchFor && <DispatchForm open={!!dispatchFor} onOpenChange={(open) => !open && setDispatchFor(undefined)} salesOrder={dispatchFor} />}
    </div>
  )
}
