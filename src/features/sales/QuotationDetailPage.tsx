import { Download, Pencil, Printer, Repeat } from "lucide-react"
import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { PrintableDocument, PrintableItemsTable } from "@/components/PrintableDocument"
import { StatusBadge } from "@/components/StatusBadge"
import { computeTotals } from "@/lib/gst"
import { exportDocumentToPDF } from "@/lib/exporters"
import { amountInWords, formatDate } from "@/lib/formatters"
import { useAppStore } from "@/store"
import { ConvertToSalesOrderDialog } from "./ConvertToSalesOrderDialog"
import { QuotationForm } from "./QuotationForm"

export function QuotationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const quotation = useAppStore((s) => s.quotations.find((q) => q.id === id))
  const customer = useAppStore((s) => s.customers.find((c) => c.id === quotation?.customerId))
  const company = useAppStore((s) => s.company)
  const employee = useAppStore((s) => s.users.find((u) => u.id === quotation?.ownerEmployeeId))
  const [editOpen, setEditOpen] = useState(false)
  const [convertOpen, setConvertOpen] = useState(false)

  if (!quotation || !customer) return <EmptyState title="Quotation not found" />

  const totals = computeTotals(quotation.items, company.state, customer.billingAddress.state)
  const items = quotation.items.map((it) => ({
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
        title={quotation.number}
        description={`${customer.name} · ${employee?.name ?? ""}`}
        actions={
          <div className="no-print flex items-center gap-2">
            <StatusBadge status={quotation.status} />
            {!quotation.convertedToSalesOrderId && (
              <Button variant="secondary" onClick={() => setConvertOpen(true)}>
                <Repeat className="h-4 w-4" /> Convert to SO
              </Button>
            )}
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" /> Edit
            </Button>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button
              onClick={() =>
                exportDocumentToPDF({
                  company,
                  docTypeLabel: "Quotation",
                  docNumber: quotation.number,
                  date: quotation.date,
                  extraMeta: [{ label: "Valid Till", value: formatDate(quotation.validTill) }],
                  billToName: customer.name,
                  billToGstin: customer.gstin,
                  billToAddress: customer.billingAddress,
                  items,
                  totalsRows: [
                    { label: "Subtotal", value: totals.subtotal },
                    { label: "Discount", value: -totals.discountTotal },
                    ...(totals.taxType === "CGST_SGST"
                      ? [{ label: "CGST", value: totals.cgst }, { label: "SGST", value: totals.sgst }]
                      : [{ label: "IGST", value: totals.igst }]),
                    { label: "Grand Total", value: totals.grandTotal, emphasize: true },
                  ],
                  amountInWords: amountInWords(totals.grandTotal),
                  footerNote: quotation.terms,
                  filename: quotation.number.replace(/\//g, "-"),
                })
              }
            >
              <Download className="h-4 w-4" /> Download PDF
            </Button>
          </div>
        }
      />

      {quotation.convertedToSalesOrderId && (
        <button
          onClick={() => navigate(`/sales-orders/${quotation.convertedToSalesOrderId}`)}
          className="no-print mb-4 block w-full rounded-[var(--radius-card)] border border-success/30 bg-success-soft px-4 py-2.5 text-left text-sm font-medium text-success hover:brightness-95"
        >
          Converted to Sales Order — click to view →
        </button>
      )}

      <PrintableDocument
        docTypeLabel="Quotation"
        docNumber={quotation.number}
        date={quotation.date}
        extraMeta={[{ label: "Valid Till", value: formatDate(quotation.validTill) }]}
        billToName={customer.name}
        billToGstin={customer.gstin}
        billToAddress={customer.billingAddress}
        footerNote={quotation.terms}
      >
        <PrintableItemsTable items={items} />
        <div className="mt-4 flex justify-end">
          <div className="w-64 text-xs">
            <Row label="Subtotal" value={totals.subtotal} />
            <Row label="Discount" value={-totals.discountTotal} />
            {totals.taxType === "CGST_SGST" ? (
              <>
                <Row label="CGST" value={totals.cgst} />
                <Row label="SGST" value={totals.sgst} />
              </>
            ) : (
              <Row label="IGST" value={totals.igst} />
            )}
            <div className="mt-1 flex justify-between border-t border-[#ddd] pt-1 text-sm font-bold text-primary">
              <span>Grand Total</span>
              <span>{totals.grandTotal.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs italic text-[#555]">Amount in words: {amountInWords(totals.grandTotal)}</p>
      </PrintableDocument>

      <QuotationForm open={editOpen} onOpenChange={setEditOpen} quotation={quotation} />
      <ConvertToSalesOrderDialog open={convertOpen} onOpenChange={setConvertOpen} quotation={quotation} />
    </div>
  )
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between py-0.5 text-[#555]">
      <span>{label}</span>
      <span>{value.toLocaleString("en-IN")}</span>
    </div>
  )
}
