import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { DebitNote } from "@/types"

const REASON_LABELS: Record<DebitNote["reason"], string> = {
  rate_difference: "Rate Difference",
  rejected_material: "Rejected Material",
  short_supply: "Short Supply",
}

interface Row extends DebitNote {
  vendorName: string
  poNumber: string
}

export function DebitNotesListPage() {
  const navigate = useNavigate()
  const debitNotes = useAppStore((s) => s.debitNotes)
  const vendors = useAppStore((s) => s.vendors)
  const purchaseOrders = useAppStore((s) => s.purchaseOrders)

  const rows: Row[] = debitNotes.map((dn) => ({
    ...dn,
    vendorName: vendors.find((v) => v.id === dn.vendorId)?.name ?? "—",
    poNumber: purchaseOrders.find((po) => po.id === dn.purchaseOrderId)?.number ?? "—",
  }))

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "number", header: "Debit Note No." },
    { accessorKey: "vendorName", header: "Vendor" },
    {
      accessorKey: "poNumber",
      header: "Purchase Order",
      cell: ({ row }) => (
        <button className="font-medium text-primary hover:underline" onClick={() => navigate(`/purchase/orders/${row.original.purchaseOrderId}`)}>
          {row.original.poNumber}
        </button>
      ),
    },
    { accessorKey: "date", header: "Date", cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: "reason", header: "Reason", cell: ({ row }) => <Badge variant="warning">{REASON_LABELS[row.original.reason]}</Badge> },
    { accessorKey: "amount", header: () => <span className="block text-right">Amount</span>, cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.amount, false)}</span> },
  ]

  return (
    <div>
      <PageHeader title="Debit Notes" description="Adjustments raised against vendor Purchase Orders." />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search debit notes..."
        onExport={() => exportToExcel("debit-notes", "Debit Notes", rows.map((r) => ({ "Debit Note": r.number, Vendor: r.vendorName, PO: r.poNumber, Date: r.date, Reason: REASON_LABELS[r.reason], Amount: r.amount })))}
      />
    </div>
  )
}
