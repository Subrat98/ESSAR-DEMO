import { format } from "date-fns"
import { Wallet } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeaderTinted } from "@/components/ui/sheet"
import { SectionCard } from "@/components/SectionHeading"
import { invoiceOutstanding } from "@/lib/ledger"
import { formatDate, formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { PaymentMode } from "@/types"

const MODES: PaymentMode[] = ["NEFT", "RTGS", "Cheque", "UPI", "Cash", "Card"]

export function ReceiptDialog({
  open,
  onOpenChange,
  customerId,
  preselectInvoiceId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  customerId?: string
  preselectInvoiceId?: string
}) {
  const customers = useAppStore((s) => s.customers)
  const invoices = useAppStore((s) => s.invoices)
  const receipts = useAppStore((s) => s.receipts)
  const creditNotes = useAppStore((s) => s.creditNotes)
  const salesOrders = useAppStore((s) => s.salesOrders)
  const recordReceipt = useAppStore((s) => s.recordReceipt)

  const [selectedCustomerId, setSelectedCustomerId] = useState(customerId ?? "")
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [mode, setMode] = useState<PaymentMode>("NEFT")
  const [referenceNo, setReferenceNo] = useState("")
  const [bank, setBank] = useState("")
  const [allocations, setAllocations] = useState<Record<string, number>>({})

  const outstandingInvoices = useMemo(() => {
    return invoices
      .filter((inv) => inv.type === "tax" && inv.customerId === selectedCustomerId)
      .map((inv) => ({ invoice: inv, outstanding: invoiceOutstanding(inv, receipts, creditNotes) }))
      .filter((x) => x.outstanding > 0.5)
      .sort((a, b) => a.invoice.date.localeCompare(b.invoice.date))
  }, [invoices, receipts, creditNotes, selectedCustomerId])

  useEffect(() => {
    if (!open) return
    setSelectedCustomerId(customerId ?? "")
    setDate(format(new Date(), "yyyy-MM-dd"))
    setMode("NEFT")
    setReferenceNo("")
    setBank("")
  }, [open, customerId])

  useEffect(() => {
    if (!open) return
    const initial: Record<string, number> = {}
    if (preselectInvoiceId) {
      const match = outstandingInvoices.find((x) => x.invoice.id === preselectInvoiceId)
      if (match) initial[match.invoice.id] = match.outstanding
    }
    setAllocations(initial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedCustomerId, preselectInvoiceId])

  const totalAmount = Object.values(allocations).reduce((s, v) => s + (v || 0), 0)

  function toggleInvoice(invoiceId: string, outstanding: number) {
    setAllocations((prev) => {
      const next = { ...prev }
      if (next[invoiceId] !== undefined) delete next[invoiceId]
      else next[invoiceId] = outstanding
      return next
    })
  }

  function handleSubmit() {
    const allocationList = Object.entries(allocations)
      .filter(([, amount]) => amount > 0)
      .map(([invoiceId, amount]) => ({ invoiceId, amount }))
    if (!selectedCustomerId || allocationList.length === 0 || !referenceNo.trim() || !bank.trim()) {
      toast.error("Select a customer, at least one invoice, and fill in the reference and bank.")
      return
    }
    const receipt = recordReceipt({ customerId: selectedCustomerId, date, mode, referenceNo, bank, allocations: allocationList })
    toast.success(`Payment Receipt ${receipt.number} recorded`, { description: formatINR(receipt.amount, false) })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="full">
        <SheetHeaderTinted icon={Wallet} title="Record Payment" />
        <SheetBody className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label required>Customer</Label>
              <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId} disabled={!!customerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Payment Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Mode</Label>
              <Select value={mode} onValueChange={(v) => setMode(v as PaymentMode)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODES.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Reference No.</Label>
              <Input value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} placeholder="UTR / Cheque No." />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label required>Bank</Label>
              <Input value={bank} onChange={(e) => setBank(e.target.value)} placeholder="e.g. HDFC Bank" />
            </div>
          </section>

          <SectionCard icon={Wallet} color="success" title="Allocate Across Invoices (part-payment supported)">
            {!selectedCustomerId ? (
              <p className="text-sm text-text-muted">Select a customer to see outstanding invoices.</p>
            ) : outstandingInvoices.length === 0 ? (
              <p className="text-sm text-text-muted">No outstanding invoices for this customer.</p>
            ) : (
              <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-success-soft/40 text-xs uppercase tracking-wide text-text-muted">
                    <tr>
                      <th className="w-8 px-3 py-2" />
                      <th className="px-3 py-2 text-left">Invoice</th>
                      <th className="px-3 py-2 text-left">SO</th>
                      <th className="px-3 py-2 text-left">Date</th>
                      <th className="px-3 py-2 text-right">Outstanding</th>
                      <th className="px-3 py-2 text-right">Allocate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outstandingInvoices.map(({ invoice, outstanding }) => {
                      const checked = allocations[invoice.id] !== undefined
                      return (
                        <tr key={invoice.id} className="border-t border-border">
                          <td className="px-3 py-2">
                            <Checkbox checked={checked} onCheckedChange={() => toggleInvoice(invoice.id, outstanding)} />
                          </td>
                          <td className="px-3 py-2 font-medium">{invoice.number}</td>
                          <td className="px-3 py-2 text-text-muted">{salesOrders.find((so) => so.id === invoice.salesOrderId)?.number ?? "—"}</td>
                          <td className="px-3 py-2 text-text-muted">{formatDate(invoice.date)}</td>
                          <td className="px-3 py-2 text-right text-text-muted">{formatINR(outstanding, false)}</td>
                          <td className="px-3 py-2">
                            <Input
                              type="number"
                              disabled={!checked}
                              className="h-8 w-28 text-right"
                              value={allocations[invoice.id] ?? 0}
                              max={outstanding}
                              onChange={(e) => setAllocations((p) => ({ ...p, [invoice.id]: Math.min(outstanding, Number(e.target.value) || 0) }))}
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          <div className="rounded-[var(--radius-card)] bg-primary-soft px-4 py-3 text-right">
            <span className="mr-2 text-xs font-semibold uppercase tracking-wide text-primary">Total Receipt Amount</span>
            <span className="text-lg font-bold text-primary">{formatINR(totalAmount, false)}</span>
          </div>
        </SheetBody>
        <SheetFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Record Payment</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
