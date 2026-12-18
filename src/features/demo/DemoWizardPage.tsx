import { format } from "date-fns"
import { nanoid } from "nanoid"
import { ArrowLeft, ArrowRight, CheckCircle2, PartyPopper } from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PageHeader } from "@/components/PageHeader"
import { formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { LineItem, UploadedFile } from "@/types"

const STEPS = [
  "Customer PO",
  "Sales Order",
  "Supplier PO",
  "Material Status",
  "Invoicing",
  "Payment",
  "Traceability",
] as const

export function DemoWizardPage() {
  const navigate = useNavigate()
  const customers = useAppStore((s) => s.customers)
  const products = useAppStore((s) => s.products)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const createSalesOrder = useAppStore((s) => s.createSalesOrder)
  const createPurchaseOrder = useAppStore((s) => s.createPurchaseOrder)
  const updateMaterialStatus = useAppStore((s) => s.updateMaterialStatus)
  const createDispatch = useAppStore((s) => s.createDispatch)
  const createInvoice = useAppStore((s) => s.createInvoice)
  const recordReceipt = useAppStore((s) => s.recordReceipt)
  const vendors = useAppStore((s) => s.vendors)

  const [step, setStep] = useState(0)
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "")
  const [poFile, setPoFile] = useState<UploadedFile | undefined>()
  const [soId, setSoId] = useState<string | undefined>()
  const [, setPoId] = useState<string | undefined>()
  const [, setProformaId] = useState<string | undefined>()
  const [taxInvoiceId, setTaxInvoiceId] = useState<string | undefined>()
  const [partReceiptDone, setPartReceiptDone] = useState(false)
  const [fullReceiptDone, setFullReceiptDone] = useState(false)

  const salesOrder = useAppStore((s) => s.salesOrders.find((so) => so.id === soId))

  useEffect(() => {
    fetch("/sample-customer-po.pdf")
      .then((r) => r.blob())
      .then(
        (blob) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result))
            reader.readAsDataURL(blob)
          }),
      )
      .then((dataUrl) => setPoFile({ id: nanoid(8), name: "Customer-PO-ESSAR-Demo.pdf", mimeType: "application/pdf", dataUrl, uploadedAt: new Date().toISOString() }))
  }, [])

  const customer = customers.find((c) => c.id === customerId)
  const vendor = vendors[0]

  function step1Generate() {
    if (!customer || !currentUser) return
    const items: LineItem[] = products.slice(0, 2).map((p) => ({
      id: nanoid(8),
      productId: p.id,
      description: p.name,
      hsnCode: p.hsnCode,
      qty: 10,
      unit: p.unit,
      rate: p.defaultRate,
      discountPercent: 0,
      gstPercent: p.gstPercent,
    }))
    const so = createSalesOrder({
      customerId,
      customerPoNumber: `DEMO-PO-${format(new Date(), "yyyyMMdd")}`,
      customerPoDate: format(new Date(), "yyyy-MM-dd"),
      expectedDeliveryDate: format(new Date(Date.now() + 20 * 86400000), "yyyy-MM-dd"),
      items,
      ownerEmployeeId: currentUser.id,
      customerPoFile: poFile,
    })
    setSoId(so.id)
    toast.success(`Sales Order ${so.number} generated`)
    setStep(1)
  }

  function step2CreatePO() {
    if (!salesOrder || !vendor) return
    const po = createPurchaseOrder({
      vendorId: vendor.id,
      salesOrderId: salesOrder.id,
      orderDate: format(new Date(), "yyyy-MM-dd"),
      expectedDeliveryDate: format(new Date(Date.now() + 10 * 86400000), "yyyy-MM-dd"),
      items: salesOrder.items,
    })
    setPoId(po.id)
    toast.success(`Supplier PO ${po.number} created and linked to ${salesOrder.number}`)
    setStep(2)
  }

  function step3AdvanceMaterial() {
    if (!salesOrder || !currentUser) return
    updateMaterialStatus(salesOrder.id, "under_process", currentUser.id, "Demo: moved to production.")
    updateMaterialStatus(salesOrder.id, "material_ready", currentUser.id, "Demo: material ready for dispatch.")
    createDispatch({
      salesOrderId: salesOrder.id,
      dispatchDate: format(new Date(), "yyyy-MM-dd"),
      transporter: "VRL Logistics",
      lrNumber: `LR${nanoid(6).toUpperCase()}`,
      vehicleNumber: "MH-04-DEMO",
      items: salesOrder.items.map((it) => ({ productId: it.productId, description: it.description, qty: it.qty, unit: it.unit })),
      partial: false,
    })
    toast.success(`${salesOrder.number} dispatched`)
    setStep(3)
  }

  function step4Invoice() {
    if (!salesOrder) return
    const proforma = createInvoice({ salesOrderId: salesOrder.id, type: "proforma", date: format(new Date(), "yyyy-MM-dd") })
    setProformaId(proforma.id)
    const tax = createInvoice({ salesOrderId: salesOrder.id, type: "tax", date: format(new Date(), "yyyy-MM-dd") })
    setTaxInvoiceId(tax.id)
    toast.success(`Proforma ${proforma.number} and Tax Invoice ${tax.number} generated`)
    setStep(4)
  }

  function step5PartPayment() {
    if (!salesOrder || !taxInvoiceId) return
    const invoice = useAppStore.getState().invoices.find((i) => i.id === taxInvoiceId)
    if (!invoice) return
    recordReceipt({
      customerId: salesOrder.customerId,
      date: format(new Date(), "yyyy-MM-dd"),
      mode: "NEFT",
      referenceNo: `DEMOREF${nanoid(5).toUpperCase()}`,
      bank: "HDFC Bank",
      allocations: [{ invoiceId: taxInvoiceId, amount: Math.round(invoice.totals.grandTotal * 0.5) }],
    })
    setPartReceiptDone(true)
    toast.success("Part-payment recorded")
  }

  function step5FullPayment() {
    if (!salesOrder || !taxInvoiceId) return
    const invoice = useAppStore.getState().invoices.find((i) => i.id === taxInvoiceId)
    const receipts = useAppStore.getState().receipts
    if (!invoice) return
    const allocated = receipts.reduce((sum, r) => sum + r.allocations.filter((a) => a.invoiceId === taxInvoiceId).reduce((s, a) => s + a.amount, 0), 0)
    const remaining = Math.round((invoice.totals.grandTotal - allocated) * 100) / 100
    if (remaining <= 0) {
      setFullReceiptDone(true)
      return
    }
    recordReceipt({
      customerId: salesOrder.customerId,
      date: format(new Date(), "yyyy-MM-dd"),
      mode: "NEFT",
      referenceNo: `DEMOREF${nanoid(5).toUpperCase()}`,
      bank: "HDFC Bank",
      allocations: [{ invoiceId: taxInvoiceId, amount: remaining }],
    })
    setFullReceiptDone(true)
    toast.success("Balance payment recorded — invoice fully paid")
    setStep(5)
  }

  return (
    <div>
      <PageHeader title="Guided Demo Scenario" description="Walk through one complete transaction end-to-end, traceable via a single Sales Order Number." />

      <div className="mb-6 flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex flex-1 items-center">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                i < step ? "bg-primary text-white" : i === step ? "bg-primary-soft text-primary ring-2 ring-primary" : "bg-surface-muted text-text-muted"
              }`}
            >
              {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </div>
            {i < STEPS.length - 1 && <div className={`mx-1 h-px flex-1 ${i < step ? "bg-primary" : "bg-border"}`} />}
          </div>
        ))}
      </div>

      <Card>
        <CardContent className="py-6">
          {step === 0 && (
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-text">Step 1 — Customer PO Received</h3>
              <p className="text-sm text-text-muted">A sample Customer PO document is pre-attached below. Pick the customer who issued it, then generate the Sales Order.</p>
              <div className="max-w-sm">
                <Select value={customerId} onValueChange={setCustomerId}>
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
              <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface-muted px-3 py-2.5 text-sm">
                <CheckCircle2 className="h-4 w-4 text-success" /> {poFile ? poFile.name : "Loading sample PO..."}
              </div>
              <div>
                <Button onClick={step1Generate} disabled={!customer || !poFile}>
                  Generate Sales Order <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 1 && salesOrder && (
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-text">Step 2 — Sales Order Generated</h3>
              <p className="text-sm text-text-muted">
                A unique Sales Order Number has been generated: <span className="font-semibold text-primary">{salesOrder.number}</span>. Every downstream document will reference it automatically.
              </p>
              <div>
                <Button onClick={step2CreatePO}>
                  Create &amp; Link Supplier PO <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && salesOrder && (
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-text">Step 3 — Supplier PO Created</h3>
              <p className="text-sm text-text-muted">
                A Supplier Purchase Order has been created with {vendor?.name} and linked to {salesOrder.number} — items, quantities and rates were auto-filled, with zero duplicate entry.
              </p>
              <div>
                <Button onClick={step3AdvanceMaterial}>
                  Advance Material Status → Dispatch <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && salesOrder && (
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-text">Step 4 — Material Ready &amp; Dispatched</h3>
              <p className="text-sm text-text-muted">Material status moved Under Process → Material Ready → Dispatched, and a delivery challan was recorded.</p>
              <div>
                <Button onClick={step4Invoice}>
                  Generate Proforma &amp; Tax Invoice <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 4 && salesOrder && (
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-text">Step 5 — Invoiced</h3>
              <p className="text-sm text-text-muted">A Proforma Invoice and a Tax Invoice have been generated from {salesOrder.number}, auto-filled with GST correctly split by state.</p>
              <div>
                <Button onClick={() => setStep(5)}>
                  Record Customer Payment <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 5 && salesOrder && taxInvoiceId && (
            <div className="flex flex-col gap-4">
              <h3 className="text-lg font-semibold text-text">Step 6 — Payment (Partial, then Full)</h3>
              <p className="text-sm text-text-muted">Record a part-payment first, then the balance — the invoice status, outstanding and ledger update automatically after each.</p>
              <div className="flex gap-2">
                <Button onClick={step5PartPayment} disabled={partReceiptDone}>
                  {partReceiptDone ? "Part-Payment Recorded ✓" : "Record Part-Payment (50%)"}
                </Button>
                <Button onClick={step5FullPayment} disabled={!partReceiptDone || fullReceiptDone}>
                  {fullReceiptDone ? "Balance Recorded ✓" : "Record Balance Payment"}
                </Button>
              </div>
              {fullReceiptDone && (
                <div>
                  <Button onClick={() => setStep(6)}>
                    View Traceability <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {step === 6 && salesOrder && (
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-2 text-lg font-semibold text-success">
                <PartyPopper className="h-5 w-5" /> Demo Scenario Complete
              </div>
              <p className="text-sm text-text-muted">
                Every record generated in this walkthrough — the Customer PO, Supplier PO, Dispatch, Proforma &amp; Tax Invoice, and both payments — is traceable through a single Sales Order Number:
              </p>
              <div className="rounded-[var(--radius-card)] bg-primary-soft px-5 py-4 text-center">
                <p className="text-2xl font-bold text-primary">{salesOrder.number}</p>
                <p className="mt-1 text-sm text-primary/80">with zero duplicate entry</p>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Stat label="Order Value" value={formatINR(salesOrder.customerPoValue, false)} />
                <Stat label="Material Status" value="Dispatched" />
                <Stat label="Invoices" value="2 (Proforma + Tax)" />
                <Stat label="Payment" value="Fully Paid" />
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => navigate(`/accounts/ledger?customerId=${salesOrder.customerId}`)}>
                  Open Customer Ledger
                </Button>
                <Button onClick={() => navigate(`/sales-orders/${salesOrder.id}`)}>Open SO 360° Traceability →</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {step > 0 && (
        <Button variant="ghost" className="mt-4" onClick={() => setStep((s) => Math.max(0, s - 1))}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-control)] border border-border px-3 py-2.5 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</p>
      <p className="mt-1 text-sm font-semibold text-text">{value}</p>
    </div>
  )
}
