import { Download, FileSpreadsheet, Printer } from "lucide-react"
import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { PrintableDocument, PrintableItemsTable, PrintableTotalsBlock } from "@/components/PrintableDocument"
import { StatusBadge } from "@/components/StatusBadge"
import { computeTotals } from "@/lib/gst"
import { exportDocumentToPDF } from "@/lib/exporters"
import { amountInWords, formatDate } from "@/lib/formatters"
import { useAppStore } from "@/store"
import { DebitNoteDialog } from "./DebitNoteDialog"

export function PurchaseOrderDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const po = useAppStore((s) => s.purchaseOrders.find((p) => p.id === id))
  const vendor = useAppStore((s) => s.vendors.find((v) => v.id === po?.vendorId))
  const salesOrder = useAppStore((s) => s.salesOrders.find((so) => so.id === po?.salesOrderId))
  const company = useAppStore((s) => s.company)
  const [debitNoteOpen, setDebitNoteOpen] = useState(false)

  if (!po || !vendor) return <EmptyState title="Purchase Order not found" />

  const totals = computeTotals(po.items, company.state, company.state)
  const items = po.items.map((it) => ({
    description: it.description,
    hsnCode: it.hsnCode,
    qty: it.qty,
    unit: it.unit,
    rate: it.rate,
    amount: it.qty * it.rate * (1 - it.discountPercent / 100),
  }))

  return (
    <div>
      <PageHeader
        title={po.number}
        description={vendor.name}
        actions={
          <div className="no-print flex items-center gap-2">
            <StatusBadge status={po.status} />
            <Button variant="secondary" onClick={() => setDebitNoteOpen(true)}>
              <FileSpreadsheet className="h-4 w-4" /> Raise Debit Note
            </Button>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button
              onClick={() =>
                exportDocumentToPDF({
                  company,
                  docTypeLabel: "Purchase Order",
                  docNumber: po.number,
                  date: po.orderDate,
                  extraMeta: [{ label: "Expected Delivery", value: formatDate(po.expectedDeliveryDate) }],
                  billToLabel: "Vendor",
                  billToName: vendor.name,
                  billToGstin: vendor.gstin,
                  billToAddress: vendor.address,
                  items,
                  totalsRows: [
                    { label: "Subtotal", value: totals.subtotal },
                    ...(totals.taxType === "CGST_SGST" ? [{ label: "CGST", value: totals.cgst }, { label: "SGST", value: totals.sgst }] : [{ label: "IGST", value: totals.igst }]),
                    { label: "Grand Total", value: totals.grandTotal, emphasize: true },
                  ],
                  amountInWords: amountInWords(totals.grandTotal),
                  filename: po.number.replace(/\//g, "-"),
                })
              }
            >
              <Download className="h-4 w-4" /> Download PDF
            </Button>
          </div>
        }
      />

      {salesOrder && (
        <button
          onClick={() => navigate(`/sales-orders/${salesOrder.id}`)}
          className="no-print mb-4 block w-full rounded-[var(--radius-card)] border border-primary/30 bg-primary-soft px-4 py-2.5 text-left text-sm font-medium text-primary hover:brightness-95"
        >
          Linked to Sales Order {salesOrder.number} — click to view the full 360° trail →
        </button>
      )}

      <PrintableDocument
        docTypeLabel="Purchase Order"
        docNumber={po.number}
        date={po.orderDate}
        extraMeta={[{ label: "Expected Delivery", value: formatDate(po.expectedDeliveryDate) }]}
        billToLabel="Vendor"
        billToName={vendor.name}
        billToGstin={vendor.gstin}
        billToAddress={vendor.address}
        showBankDetails
      >
        <PrintableItemsTable items={items} />
        <PrintableTotalsBlock
          rows={
            totals.taxType === "CGST_SGST"
              ? [{ label: "CGST", value: totals.cgst }, { label: "SGST", value: totals.sgst }]
              : [{ label: "IGST", value: totals.igst }]
          }
          grandTotal={totals.grandTotal}
        />
        <p className="mt-3 text-xs italic text-[#555]">Amount in words: {amountInWords(totals.grandTotal)}</p>
      </PrintableDocument>

      <DebitNoteDialog open={debitNoteOpen} onOpenChange={setDebitNoteOpen} purchaseOrder={po} />
    </div>
  )
}
