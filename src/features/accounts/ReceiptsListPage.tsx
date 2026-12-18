import type { ColumnDef } from "@tanstack/react-table"
import { Plus } from "lucide-react"
import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR } from "@/lib/formatters"
import { canRecordPayment } from "@/lib/permissions"
import { useAppStore } from "@/store"
import type { Receipt } from "@/types"
import { ReceiptDialog } from "./ReceiptDialog"

interface Row extends Receipt {
  customerName: string
}

export function ReceiptsListPage() {
  const receipts = useAppStore((s) => s.receipts)
  const customers = useAppStore((s) => s.customers)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const [searchParams, setSearchParams] = useSearchParams()
  const [dialogOpen, setDialogOpen] = useState(searchParams.get("new") === "1")

  const rows: Row[] = receipts.map((r) => ({ ...r, customerName: customers.find((c) => c.id === r.customerId)?.name ?? "—" }))

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "number", header: "Receipt No." },
    { accessorKey: "customerName", header: "Customer" },
    { accessorKey: "date", header: "Date", cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: "mode", header: "Mode", cell: ({ row }) => <Badge variant="info">{row.original.mode}</Badge> },
    { accessorKey: "referenceNo", header: "Reference No." },
    { accessorKey: "bank", header: "Bank" },
    {
      accessorKey: "allocations",
      header: "Invoices",
      cell: ({ row }) => <span className="text-text-muted">{row.original.allocations.length} invoice(s)</span>,
    },
    { accessorKey: "amount", header: () => <span className="block text-right">Amount</span>, cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.amount, false)}</span> },
  ]

  return (
    <div>
      <PageHeader
        title="Payment Receipts"
        description="Record customer payments and allocate them across one or more invoices."
        actions={
          canRecordPayment(currentUser?.role ?? "sales_employee") ? (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4" /> Record Payment
            </Button>
          ) : undefined
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search receipts..."
        onExport={() => exportToExcel("receipts", "Receipts", rows.map((r) => ({ "Receipt No.": r.number, Customer: r.customerName, Date: r.date, Mode: r.mode, Reference: r.referenceNo, Bank: r.bank, Amount: r.amount })))}
      />
      <ReceiptDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open && searchParams.get("new")) setSearchParams({}, { replace: true })
        }}
      />
    </div>
  )
}
