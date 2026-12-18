import { format, subMonths } from "date-fns"
import { useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DataTable } from "@/components/DataTable"
import { KpiCard } from "@/components/KpiCard"
import { PageHeader } from "@/components/PageHeader"
import { computeTotals } from "@/lib/gst"
import { exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"
import { Receipt, ShoppingCart } from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import { useShallow } from "zustand/react/shallow"

interface SalesGstRow {
  invoiceNo: string
  customer: string
  date: string
  taxable: number
  cgst: number
  sgst: number
  igst: number
  total: number
}

interface PurchaseGstRow {
  poNo: string
  vendor: string
  date: string
  taxable: number
  cgst: number
  sgst: number
  igst: number
  total: number
}

export function GstReportsPage() {
  const invoices = useAppStore(useShallow((s) => s.invoices.filter((i) => i.type === "tax")))
  const customers = useAppStore((s) => s.customers)
  const purchaseOrders = useAppStore((s) => s.purchaseOrders)
  const vendors = useAppStore((s) => s.vendors)
  const company = useAppStore((s) => s.company)

  const [from, setFrom] = useState(format(subMonths(new Date(), 1), "yyyy-MM-dd"))
  const [to, setTo] = useState(format(new Date(), "yyyy-MM-dd"))

  const salesRows: SalesGstRow[] = useMemo(
    () =>
      invoices
        .filter((inv) => inv.date >= from && inv.date <= to)
        .map((inv) => ({
          invoiceNo: inv.number,
          customer: customers.find((c) => c.id === inv.customerId)?.name ?? "—",
          date: inv.date,
          taxable: inv.totals.taxableValue,
          cgst: inv.totals.cgst,
          sgst: inv.totals.sgst,
          igst: inv.totals.igst,
          total: inv.totals.grandTotal,
        }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [invoices, customers, from, to],
  )

  const purchaseRows: PurchaseGstRow[] = useMemo(
    () =>
      purchaseOrders
        .filter((po) => po.orderDate >= from && po.orderDate <= to)
        .map((po) => {
          const totals = computeTotals(po.items, company.state, company.state)
          return {
            poNo: po.number,
            vendor: vendors.find((v) => v.id === po.vendorId)?.name ?? "—",
            date: po.orderDate,
            taxable: totals.taxableValue,
            cgst: totals.cgst,
            sgst: totals.sgst,
            igst: totals.igst,
            total: totals.grandTotal,
          }
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [purchaseOrders, vendors, company, from, to],
  )

  const outputGst = salesRows.reduce((s, r) => s + r.cgst + r.sgst + r.igst, 0)
  const inputGst = purchaseRows.reduce((s, r) => s + r.cgst + r.sgst + r.igst, 0)

  const salesColumns: ColumnDef<SalesGstRow, unknown>[] = [
    { accessorKey: "invoiceNo", header: "Invoice No." },
    { accessorKey: "customer", header: "Customer" },
    { accessorKey: "date", header: "Date", cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: "taxable", header: () => <span className="block text-right">Taxable</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.taxable, false)}</span> },
    { accessorKey: "cgst", header: () => <span className="block text-right">CGST</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.cgst, false)}</span> },
    { accessorKey: "sgst", header: () => <span className="block text-right">SGST</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.sgst, false)}</span> },
    { accessorKey: "igst", header: () => <span className="block text-right">IGST</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.igst, false)}</span> },
    { accessorKey: "total", header: () => <span className="block text-right">Total</span>, cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.total, false)}</span> },
  ]

  const purchaseColumns: ColumnDef<PurchaseGstRow, unknown>[] = [
    { accessorKey: "poNo", header: "PO No." },
    { accessorKey: "vendor", header: "Vendor" },
    { accessorKey: "date", header: "Date", cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: "taxable", header: () => <span className="block text-right">Taxable</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.taxable, false)}</span> },
    { accessorKey: "cgst", header: () => <span className="block text-right">CGST</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.cgst, false)}</span> },
    { accessorKey: "sgst", header: () => <span className="block text-right">SGST</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.sgst, false)}</span> },
    { accessorKey: "igst", header: () => <span className="block text-right">IGST</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.igst, false)}</span> },
    { accessorKey: "total", header: () => <span className="block text-right">Total</span>, cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.total, false)}</span> },
  ]

  return (
    <div>
      <PageHeader title="GST Reports" description="Sales (output) and purchase (input) GST registers, invoice-wise." />

      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-end gap-4 py-4">
          <div className="flex flex-col gap-1.5">
            <Label>From</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>To</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Output GST (Sales)" value={outputGst} format={(n) => formatINR(n, false)} icon={Receipt} color="primary" />
        <KpiCard label="Input GST (Purchase)" value={inputGst} format={(n) => formatINR(n, false)} icon={ShoppingCart} color="accent" />
        <KpiCard
          label="Net GST Payable"
          value={Math.max(0, outputGst - inputGst)}
          format={(n) => formatINR(n, false)}
          icon={Receipt}
          color={outputGst - inputGst > 0 ? "danger" : "success"}
        />
      </div>

      <h3 className="mb-3 text-sm font-semibold text-text">Sales GST Register (Output)</h3>
      <div className="mb-8">
        <DataTable
          columns={salesColumns}
          data={salesRows}
          searchPlaceholder="Search sales GST..."
          onExport={() =>
            exportToExcel(
              "sales-gst-register",
              "Sales GST",
              salesRows.map((r) => ({ "Invoice No.": r.invoiceNo, Customer: r.customer, Date: r.date, Taxable: r.taxable, CGST: r.cgst, SGST: r.sgst, IGST: r.igst, Total: r.total })),
            )
          }
        />
      </div>

      <h3 className="mb-3 text-sm font-semibold text-text">Purchase GST Register (Input)</h3>
      <DataTable
        columns={purchaseColumns}
        data={purchaseRows}
        searchPlaceholder="Search purchase GST..."
        onExport={() =>
          exportToExcel(
            "purchase-gst-register",
            "Purchase GST",
            purchaseRows.map((r) => ({ "PO No.": r.poNo, Vendor: r.vendor, Date: r.date, Taxable: r.taxable, CGST: r.cgst, SGST: r.sgst, IGST: r.igst, Total: r.total })),
          )
        }
      />
    </div>
  )
}
