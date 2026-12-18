import { Download, FileMinus, Printer, Wallet } from "lucide-react"
import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { PrintableDocument, PrintableItemsTable } from "@/components/PrintableDocument"
import { StatusBadge } from "@/components/StatusBadge"
import { invoiceOutstanding } from "@/lib/ledger"
import { exportDocumentToPDF } from "@/lib/exporters"
import { amountInWords, formatDate, formatINR } from "@/lib/formatters"
import { canRecordPayment } from "@/lib/permissions"
import { useAppStore } from "@/store"
import { useShallow } from "zustand/react/shallow"
import { CreditNoteDialog } from "./CreditNoteDialog"
import { ReceiptDialog } from "./ReceiptDialog"

export function InvoiceDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const invoice = useAppStore((s) => s.invoices.find((i) => i.id === id))
  const customer = useAppStore((s) => s.customers.find((c) => c.id === invoice?.customerId))
  const salesOrder = useAppStore((s) => s.salesOrders.find((so) => so.id === invoice?.salesOrderId))
  const company = useAppStore((s) => s.company)
  const receipts = useAppStore((s) => s.receipts)
  const creditNotes = useAppStore(useShallow((s) => s.creditNotes.filter((cn) => cn.invoiceId === id)))
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const [receiptOpen, setReceiptOpen] = useState(false)
  const [creditNoteOpen, setCreditNoteOpen] = useState(false)

  if (!invoice || !customer) return <EmptyState title="Invoice not found" />

  const totals = invoice.totals
  const outstanding = invoiceOutstanding(invoice, receipts, creditNotes)
  const items = invoice.items.map((it) => ({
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
        title={invoice.number}
        description={`${customer.name} • ${invoice.type === "proforma" ? "Proforma Invoice" : "Tax Invoice"}`}
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            <StatusBadge status={invoice.status} />
            {invoice.type === "tax" && outstanding > 0.5 && canRecordPayment(currentUser?.role ?? "sales_employee") && (
              <Button variant="secondary" onClick={() => setReceiptOpen(true)}>
                <Wallet className="h-4 w-4" /> Record Payment
              </Button>
            )}
            {invoice.type === "tax" && (
              <Button variant="secondary" onClick={() => setCreditNoteOpen(true)}>
                <FileMinus className="h-4 w-4" /> Issue Credit Note
              </Button>
            )}
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
            <Button
              onClick={() =>
                exportDocumentToPDF({
                  company,
                  docTypeLabel: invoice.type === "proforma" ? "Proforma Invoice" : "Tax Invoice",
                  docNumber: invoice.number,
                  date: invoice.date,
                  extraMeta: [{ label: "Due Date", value: formatDate(invoice.dueDate) }],
                  billToName: customer.name,
                  billToGstin: customer.gstin,
                  billToAddress: customer.billingAddress,
                  items,
                  totalsRows: [
                    { label: "Subtotal", value: totals.subtotal },
                    ...(totals.taxType === "CGST_SGST" ? [{ label: "CGST", value: totals.cgst }, { label: "SGST", value: totals.sgst }] : [{ label: "IGST", value: totals.igst }]),
                    { label: "Grand Total", value: totals.grandTotal, emphasize: true },
                  ],
                  amountInWords: amountInWords(totals.grandTotal),
                  footerNote: "Subject to Thane jurisdiction. Goods once sold will not be taken back.",
                  filename: invoice.number.replace(/\//g, "-"),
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
          Linked to Sales Order {salesOrder.number} — view the full 360° trail →
        </button>
      )}

      <PrintableDocument
        docTypeLabel={invoice.type === "proforma" ? "Proforma Invoice" : "Tax Invoice"}
        docNumber={invoice.number}
        date={invoice.date}
        extraMeta={[{ label: "Due Date", value: formatDate(invoice.dueDate) }]}
        billToName={customer.name}
        billToGstin={customer.gstin}
        billToAddress={customer.billingAddress}
        showBankDetails
        footerNote="Subject to Thane jurisdiction. Goods once sold will not be taken back."
      >
        <PrintableItemsTable items={items} />
        <div className="mt-4 flex justify-end">
          <div className="w-64 text-xs">
            <Row label="Subtotal" value={totals.subtotal} />
            {totals.discountTotal > 0 && <Row label="Discount" value={-totals.discountTotal} />}
            {totals.taxType === "CGST_SGST" ? (
              <>
                <Row label="CGST" value={totals.cgst} />
                <Row label="SGST" value={totals.sgst} />
              </>
            ) : (
              <Row label="IGST" value={totals.igst} />
            )}
            {totals.roundOff !== 0 && <Row label="Round Off" value={totals.roundOff} />}
            <div className="mt-1 flex justify-between border-t border-[#ddd] pt-1 text-sm font-bold text-primary">
              <span>Grand Total</span>
              <span>{totals.grandTotal.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs italic text-[#555]">Amount in words: {amountInWords(totals.grandTotal)}</p>
        {invoice.type === "tax" && (
          <p className="mt-2 text-xs text-[#555]">
            Outstanding: <span className="font-semibold text-[#111]">{formatINR(outstanding, false)}</span>
          </p>
        )}
      </PrintableDocument>

      {invoice.type === "tax" && (
        <>
          <ReceiptDialog open={receiptOpen} onOpenChange={setReceiptOpen} customerId={customer.id} preselectInvoiceId={invoice.id} />
          <CreditNoteDialog open={creditNoteOpen} onOpenChange={setCreditNoteOpen} invoice={invoice} />
        </>
      )}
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
