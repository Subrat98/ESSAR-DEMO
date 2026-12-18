import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "react-router-dom"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { CreditNote } from "@/types"

interface Row extends CreditNote {
  customerName: string
  invoiceNumber: string
}

export function CreditNotesListPage() {
  const navigate = useNavigate()
  const creditNotes = useAppStore((s) => s.creditNotes)
  const customers = useAppStore((s) => s.customers)
  const invoices = useAppStore((s) => s.invoices)

  const rows: Row[] = creditNotes.map((cn) => ({
    ...cn,
    customerName: customers.find((c) => c.id === cn.customerId)?.name ?? "—",
    invoiceNumber: invoices.find((i) => i.id === cn.invoiceId)?.number ?? "—",
  }))

  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: "number", header: "Credit Note No." },
    { accessorKey: "customerName", header: "Customer" },
    {
      accessorKey: "invoiceNumber",
      header: "Against Invoice",
      cell: ({ row }) => (
        <button className="font-medium text-primary hover:underline" onClick={() => navigate(`/accounts/invoices/${row.original.invoiceId}`)}>
          {row.original.invoiceNumber}
        </button>
      ),
    },
    { accessorKey: "date", header: "Date", cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: "reason", header: "Reason" },
    { accessorKey: "amount", header: () => <span className="block text-right">Amount</span>, cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.amount, false)}</span> },
  ]

  return (
    <div>
      <PageHeader title="Credit Notes" description="Adjustments issued against customer Tax Invoices." />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search credit notes..."
        onExport={() => exportToExcel("credit-notes", "Credit Notes", rows.map((r) => ({ "Credit Note": r.number, Customer: r.customerName, Invoice: r.invoiceNumber, Date: r.date, Reason: r.reason, Amount: r.amount })))}
      />
    </div>
  )
}
