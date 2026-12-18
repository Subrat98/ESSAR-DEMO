import type { ColumnDef } from "@tanstack/react-table"
import { AlertTriangle, Banknote, Clock } from "lucide-react"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useShallow } from "zustand/react/shallow"
import { DataTable } from "@/components/DataTable"
import { KpiCard } from "@/components/KpiCard"
import { PageHeader } from "@/components/PageHeader"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatusBadge } from "@/components/StatusBadge"
import { ageingBucketFor, creditDaysVariance, daysOutstanding } from "@/lib/ageing"
import { exportTableToPDF, exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR, formatINRCompact } from "@/lib/formatters"
import { invoiceOutstanding } from "@/lib/ledger"
import { useAppStore } from "@/store"
import type { AgeingBucket } from "@/types"

interface Row {
  invoiceId: string
  invoiceNumber: string
  customerId: string
  customerName: string
  invoiceDate: string
  creditDays: number
  daysOutstanding: number
  variance: number
  bucket: AgeingBucket["label"]
  outstanding: number
}

const BUCKETS: AgeingBucket["label"][] = ["0-30", "31-60", "61-90", "90+"]

export function PendingPaymentsPage() {
  const navigate = useNavigate()
  const invoices = useAppStore((s) => s.invoices)
  const receipts = useAppStore((s) => s.receipts)
  const creditNotes = useAppStore((s) => s.creditNotes)
  const customers = useAppStore(useShallow((s) => s.customers))

  const [customerFilter, setCustomerFilter] = useState("all")
  const [bucketFilter, setBucketFilter] = useState("all")

  const allRows: Row[] = useMemo(() => {
    const today = new Date()
    const rows: Row[] = []
    for (const inv of invoices) {
      if (inv.type !== "tax") continue
      const outstanding = invoiceOutstanding(inv, receipts, creditNotes)
      if (outstanding <= 0.5) continue
      const customer = customers.find((c) => c.id === inv.customerId)
      const days = daysOutstanding(inv.date, today)
      rows.push({
        invoiceId: inv.id,
        invoiceNumber: inv.number,
        customerId: inv.customerId,
        customerName: customer?.name ?? "—",
        invoiceDate: inv.date,
        creditDays: customer?.creditDays ?? 0,
        daysOutstanding: days,
        variance: creditDaysVariance(inv.date, customer?.creditDays ?? 0, today),
        bucket: ageingBucketFor(days),
        outstanding,
      })
    }
    return rows.sort((a, b) => b.daysOutstanding - a.daysOutstanding)
  }, [invoices, receipts, creditNotes, customers])

  const rows = useMemo(
    () =>
      allRows.filter(
        (r) => (customerFilter === "all" || r.customerId === customerFilter) && (bucketFilter === "all" || r.bucket === bucketFilter),
      ),
    [allRows, customerFilter, bucketFilter],
  )

  const totalOutstanding = allRows.reduce((sum, r) => sum + r.outstanding, 0)
  const overdueRows = allRows.filter((r) => r.variance > 0)
  const overdueValue = overdueRows.reduce((sum, r) => sum + r.outstanding, 0)
  const worstBucketValue = allRows.filter((r) => r.bucket === "90+").reduce((sum, r) => sum + r.outstanding, 0)

  const columns: ColumnDef<Row, unknown>[] = [
    {
      accessorKey: "invoiceNumber",
      header: "Invoice No.",
      cell: ({ row }) => (
        <button className="font-semibold text-primary hover:underline" onClick={() => navigate(`/accounts/invoices/${row.original.invoiceId}`)}>
          {row.original.invoiceNumber}
        </button>
      ),
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: ({ row }) => (
        <button className="text-primary hover:underline" onClick={() => navigate(`/accounts/ledger?customerId=${row.original.customerId}`)}>
          {row.original.customerName}
        </button>
      ),
    },
    { accessorKey: "invoiceDate", header: "Invoice Date", cell: ({ row }) => formatDate(row.original.invoiceDate) },
    {
      id: "creditDays",
      header: () => <span className="block text-right">Agreed Credit Days</span>,
      cell: ({ row }) => <span className="block text-right">{row.original.creditDays}</span>,
    },
    {
      id: "daysOutstanding",
      header: () => <span className="block text-right">Actual Days Outstanding</span>,
      cell: ({ row }) => <span className="block text-right">{row.original.daysOutstanding}</span>,
    },
    {
      id: "variance",
      header: () => <span className="block text-right">Variance</span>,
      cell: ({ row }) => {
        const v = row.original.variance
        return (
          <span className={`block text-right font-medium ${v > 0 ? "text-danger" : "text-success"}`}>
            {v > 0 ? `+${v}d` : `${v}d`}
          </span>
        )
      },
    },
    { accessorKey: "bucket", header: "Ageing Bucket", cell: ({ row }) => <StatusBadge status={`ageing_${row.original.bucket}`} /> },
    {
      id: "outstanding",
      header: () => <span className="block text-right">Outstanding</span>,
      cell: ({ row }) => <span className="block text-right font-semibold">{formatINR(row.original.outstanding, false)}</span>,
    },
  ]

  function exportRows() {
    exportToExcel(
      "pending-payments",
      "Pending Payments",
      rows.map((r) => ({
        "Invoice No.": r.invoiceNumber,
        Customer: r.customerName,
        "Invoice Date": r.invoiceDate,
        "Agreed Credit Days": r.creditDays,
        "Actual Days Outstanding": r.daysOutstanding,
        "Variance (days)": r.variance,
        "Ageing Bucket": r.bucket,
        Outstanding: r.outstanding,
      })),
    )
  }

  function exportPDF() {
    exportTableToPDF({
      title: "Pending Payment Tracker",
      subtitle: `${rows.length} outstanding invoice(s) as of ${formatDate(new Date().toISOString())}`,
      columns: ["Invoice No.", "Customer", "Invoice Date", "Credit Days", "Days Outstanding", "Variance", "Bucket", "Outstanding"],
      rows: rows.map((r) => [
        r.invoiceNumber,
        r.customerName,
        formatDate(r.invoiceDate),
        r.creditDays,
        r.daysOutstanding,
        r.variance > 0 ? `+${r.variance}d` : `${r.variance}d`,
        r.bucket,
        formatINR(r.outstanding, false),
      ]),
      filename: "pending-payments",
    })
  }

  return (
    <div>
      <PageHeader
        title="Pending Payment Tracker"
        description="Customer-wise and invoice-wise outstanding, with agreed credit terms against actual days outstanding."
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Total Outstanding" value={totalOutstanding} format={(n) => formatINRCompact(n)} icon={Banknote} color="warning" />
        <KpiCard
          label="Past Credit Terms"
          value={overdueValue}
          format={(n) => formatINRCompact(n)}
          icon={AlertTriangle}
          color="danger"
          trendLabel={`${overdueRows.length} invoice(s) beyond agreed credit days`}
        />
        <KpiCard label="90+ Days Outstanding" value={worstBucketValue} format={(n) => formatINRCompact(n)} icon={Clock} color="info" />
      </div>

      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search invoice or customer..."
        onExport={exportRows}
        emptyTitle="No pending payments"
        emptyDescription="Every tax invoice has been fully collected."
        rowClassName={(row) => (row.variance > 0 ? "border-l-2 border-l-danger" : undefined)}
        toolbarExtra={
          <>
            <Select value={customerFilter} onValueChange={setCustomerFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Customer" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Customers</SelectItem>
                {customers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={bucketFilter} onValueChange={setBucketFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Ageing" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Ageing</SelectItem>
                {BUCKETS.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b} days
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <button
              type="button"
              onClick={exportPDF}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-3 text-sm font-medium text-text hover:bg-surface-muted"
            >
              Export PDF
            </button>
          </>
        }
      />
    </div>
  )
}
