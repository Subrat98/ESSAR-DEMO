import { motion } from "framer-motion"
import { CheckCircle2, Circle, FileText, Package, Receipt as ReceiptIcon, ShoppingCart, Truck, Wallet } from "lucide-react"
import { type ReactNode, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DocumentPreview } from "@/components/DocumentPreview"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { StatusBadge } from "@/components/StatusBadge"
import { outstandingBalance, buildLedgerEntries } from "@/lib/ledger"
import { formatDate, formatDateTime, formatINR, initials } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { MaterialStatus } from "@/types"
import { DispatchForm } from "@/features/dispatch/DispatchForm"
import { InvoiceCreateDialog } from "@/features/accounts/InvoiceCreateDialog"
import { PurchaseOrderForm } from "@/features/purchase/PurchaseOrderForm"
import { MaterialStatusDialog } from "./MaterialStatusDialog"
import { useShallow } from "zustand/react/shallow"

type StageStatus = "completed" | "current" | "pending"
interface Stage {
  key: string
  label: string
  status: StageStatus
  date?: string
}

const MATERIAL_ORDER: MaterialStatus[] = ["order_placed", "under_process", "material_ready", "dispatched"]

export function SalesOrderDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const so = useAppStore((s) => s.salesOrders.find((x) => x.id === id))
  const customer = useAppStore((s) => s.customers.find((c) => c.id === so?.customerId))
  const owner = useAppStore((s) => s.users.find((u) => u.id === so?.ownerEmployeeId))
  const users = useAppStore((s) => s.users)
  const purchaseOrders = useAppStore(useShallow((s) => s.purchaseOrders.filter((po) => po.salesOrderId === id)))
  const vendors = useAppStore((s) => s.vendors)
  const dispatches = useAppStore(useShallow((s) => s.dispatches.filter((d) => d.salesOrderId === id)))
  const invoices = useAppStore(useShallow((s) => s.invoices.filter((inv) => inv.salesOrderId === id)))
  const receipts = useAppStore((s) => s.receipts)
  const creditNotes = useAppStore((s) => s.creditNotes)
  const auditLog = useAppStore((s) => s.auditLog)
  const closeSalesOrder = useAppStore((s) => s.closeSalesOrder)

  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [poFormOpen, setPoFormOpen] = useState(false)
  const [dispatchFormOpen, setDispatchFormOpen] = useState(false)
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const taxInvoices = invoices.filter((inv) => inv.type === "tax")
  const relevantInvoiceIds = new Set(taxInvoices.map((i) => i.id))
  const relevantReceipts = useMemo(() => receipts.filter((r) => r.allocations.some((a) => relevantInvoiceIds.has(a.invoiceId))), [receipts, relevantInvoiceIds]) // eslint-disable-line react-hooks/exhaustive-deps

  const invoicedValue = taxInvoices.reduce((s, i) => s + i.totals.grandTotal, 0)
  const receivedValue = relevantReceipts.reduce((s, r) => s + r.allocations.filter((a) => relevantInvoiceIds.has(a.invoiceId)).reduce((x, a) => x + a.amount, 0), 0)
  const creditedValue = creditNotes.filter((cn) => relevantInvoiceIds.has(cn.invoiceId)).reduce((s, cn) => s + cn.amount, 0)
  const outstandingValue = Math.max(0, invoicedValue - receivedValue - creditedValue)

  const customerOutstanding = useMemo(() => {
    if (!customer) return 0
    return outstandingBalance(buildLedgerEntries(customer.id, useAppStore.getState().invoices, creditNotes, receipts))
  }, [customer, creditNotes, receipts])

  if (!so || !customer) return <EmptyState title="Sales Order not found" />

  const stages: Stage[] = useMemo(() => {
    const materialIdx = MATERIAL_ORDER.indexOf(so.materialStatus)
    const hasPO = purchaseOrders.length > 0
    const hasInvoice = taxInvoices.length > 0
    const fullyPaid = hasInvoice && taxInvoices.every((inv) => inv.status === "paid")
    const anyPaymentMade = receivedValue > 0

    const list: Stage[] = [
      { key: "po_received", label: "Customer PO Received", status: "completed", date: so.customerPoDate },
      { key: "so_generated", label: "SO Generated", status: "completed", date: so.createdAt.slice(0, 10) },
      { key: "supplier_po", label: "Supplier PO Created", status: hasPO ? "completed" : "pending", date: hasPO ? purchaseOrders[0].orderDate : undefined },
      { key: "under_process", label: "Under Process", status: materialIdx > 1 ? "completed" : materialIdx === 1 ? "current" : "pending" },
      { key: "material_ready", label: "Material Ready", status: materialIdx > 2 ? "completed" : materialIdx === 2 ? "current" : "pending" },
      { key: "dispatched", label: "Dispatched", status: materialIdx === 3 ? "completed" : "pending", date: dispatches[0]?.dispatchDate },
      { key: "invoiced", label: "Invoiced", status: hasInvoice ? "completed" : "pending", date: taxInvoices[0]?.date },
      { key: "payment", label: fullyPaid ? "Payment (Full)" : "Payment (Partial/Full)", status: fullyPaid ? "completed" : anyPaymentMade ? "current" : "pending" },
      { key: "closed", label: "Closed", status: so.closed ? "completed" : "pending" },
    ]
    // mark the first pending stage after the last completed one as "current" if nothing else claimed it
    let sawPending = false
    for (const stage of list) {
      if (stage.status === "pending" && !sawPending) {
        sawPending = true
        if (!list.some((s2) => s2.status === "current")) stage.status = "current"
      }
    }
    return list
  }, [so, purchaseOrders, dispatches, taxInvoices, receivedValue])

  const timelineEvents = useMemo(() => {
    const ids = new Set<string>([
      so.id,
      ...purchaseOrders.map((p) => p.id),
      ...dispatches.map((d) => d.id),
      ...invoices.map((i) => i.id),
      ...relevantReceipts.map((r) => r.id),
    ])
    return auditLog.filter((a) => ids.has(a.recordId)).sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  }, [auditLog, so, purchaseOrders, dispatches, invoices, relevantReceipts])

  const canCreatePO = purchaseOrders.length === 0 || true // multiple supplier POs are allowed
  const canDispatch = so.materialStatus === "material_ready"
  const canInvoice = !so.closed
  const canClose = !so.closed && outstandingValue <= 0.5 && so.materialStatus === "dispatched" && taxInvoices.length > 0

  return (
    <div>
      <PageHeader
        title={so.number}
        description={`${customer.name} • Customer PO ${so.customerPoNumber}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={so.materialStatus} />
            {!so.closed && so.materialStatus !== "dispatched" && (
              <Button variant="secondary" onClick={() => setStatusDialogOpen(true)}>
                Update Material Status
              </Button>
            )}
            {canCreatePO && !so.closed && (
              <Button variant="secondary" onClick={() => setPoFormOpen(true)}>
                <ShoppingCart className="h-4 w-4" /> Create Supplier PO
              </Button>
            )}
            {canDispatch && (
              <Button variant="secondary" onClick={() => setDispatchFormOpen(true)}>
                <Truck className="h-4 w-4" /> Create Dispatch
              </Button>
            )}
            {canInvoice && (
              <Button variant="secondary" onClick={() => setInvoiceDialogOpen(true)}>
                <ReceiptIcon className="h-4 w-4" /> Generate Invoice
              </Button>
            )}
            {canClose && (
              <Button onClick={() => closeSalesOrder(so.id)}>
                <CheckCircle2 className="h-4 w-4" /> Close Sales Order
              </Button>
            )}
          </div>
        }
      />

      {/* Fact grid */}
      <Card className="mb-6">
        <CardContent className="grid grid-cols-2 gap-6 py-5 sm:grid-cols-4">
          <Fact label="Customer PO No." value={so.customerPoNumber} />
          <Fact label="PO Date" value={formatDate(so.customerPoDate)} />
          <Fact label="Expected Delivery" value={formatDate(so.expectedDeliveryDate)} />
          <Fact label="Order Value" value={formatINR(so.customerPoValue, false)} />
          <Fact label="Customer" value={customer.name} />
          <Fact label="Sales Owner" value={owner?.name ?? "—"} />
          <Fact label="Customer Outstanding" value={formatINR(customerOutstanding, false)} danger={customerOutstanding > 0} />
          <Fact
            label="Customer PO Document"
            value={
              so.customerPoFile ? (
                <button className="font-medium text-primary hover:underline" onClick={() => setPreviewOpen(true)}>
                  View document
                </button>
              ) : (
                "Not uploaded"
              )
            }
          />
        </CardContent>
      </Card>

      {/* Stepper */}
      <Card className="mb-6 overflow-x-auto">
        <CardContent className="py-6">
          <div className="flex min-w-[900px] items-start">
            {stages.map((stage, idx) => (
              <div key={stage.key} className="flex flex-1 flex-col items-center text-center">
                <div className="flex w-full items-center">
                  <div className={`h-px flex-1 ${idx === 0 ? "opacity-0" : stage.status !== "pending" ? "bg-primary" : "bg-border"}`} />
                  <StageIcon status={stage.status} />
                  <div className={`h-px flex-1 ${idx === stages.length - 1 ? "opacity-0" : stage.status === "completed" ? "bg-primary" : "bg-border"}`} />
                </div>
                <p className={`mt-2 max-w-[100px] text-xs font-medium ${stage.status === "pending" ? "text-text-muted" : "text-text"}`}>{stage.label}</p>
                {stage.date && <p className="mt-0.5 text-[11px] text-text-muted">{formatDate(stage.date)}</p>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Summary strip */}
          <Card>
            <CardContent className="py-5">
              <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryStat label="Order Value" value={so.customerPoValue} />
                <SummaryStat label="Invoiced" value={invoicedValue} />
                <SummaryStat label="Received" value={receivedValue} tone="success" />
                <SummaryStat label="Outstanding" value={outstandingValue} tone={outstandingValue > 0 ? "danger" : "success"} />
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                <motion.div
                  className="h-full rounded-full bg-success"
                  initial={{ width: 0 }}
                  animate={{ width: `${so.customerPoValue > 0 ? Math.min(100, (receivedValue / so.customerPoValue) * 100) : 0}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-text-muted">{so.customerPoValue > 0 ? Math.round((receivedValue / so.customerPoValue) * 100) : 0}% of order value received</p>
            </CardContent>
          </Card>

          {/* Linked document cards */}
          <LinkedCard
            icon={<FileText className="h-4 w-4" />}
            title="Customer PO"
            emptyLabel="No customer PO"
            rows={[
              {
                id: so.id,
                label: so.customerPoNumber,
                sub: formatDate(so.customerPoDate),
                amount: so.customerPoValue,
                badge: <StatusBadge status={so.materialStatus} />,
                onOpen: so.customerPoFile ? () => setPreviewOpen(true) : undefined,
              },
            ]}
          />

          <LinkedCard
            icon={<ShoppingCart className="h-4 w-4" />}
            title="Supplier Purchase Orders"
            emptyLabel="No supplier PO created yet"
            rows={purchaseOrders.map((po) => ({
              id: po.id,
              label: po.number,
              sub: vendors.find((v) => v.id === po.vendorId)?.name ?? "—",
              amount: undefined,
              badge: <StatusBadge status={po.status} />,
              onOpen: () => navigate(`/purchase/orders/${po.id}`),
            }))}
          />

          <LinkedCard
            icon={<Package className="h-4 w-4" />}
            title="Dispatches"
            emptyLabel="Nothing dispatched yet"
            rows={dispatches.map((d) => ({
              id: d.id,
              label: d.number,
              sub: `${d.transporter} • ${formatDate(d.dispatchDate)}`,
              amount: undefined,
              badge: <Badge variant={d.partial ? "warning" : "success"}>{d.partial ? "Partial" : "Full"}</Badge>,
              onOpen: () => navigate("/dispatch"),
            }))}
          />

          <LinkedCard
            icon={<ReceiptIcon className="h-4 w-4" />}
            title="Invoices"
            emptyLabel="No invoice generated yet"
            rows={invoices.map((inv) => ({
              id: inv.id,
              label: inv.number,
              sub: inv.type === "proforma" ? "Proforma Invoice" : "Tax Invoice",
              amount: inv.totals.grandTotal,
              badge: <StatusBadge status={inv.status} />,
              onOpen: () => navigate(`/accounts/invoices/${inv.id}`),
            }))}
          />

          <LinkedCard
            icon={<Wallet className="h-4 w-4" />}
            title="Payments"
            emptyLabel="No payment received yet"
            rows={relevantReceipts.map((r) => ({
              id: r.id,
              label: r.number,
              sub: `${r.mode} • ${formatDate(r.date)}`,
              amount: r.allocations.filter((a) => relevantInvoiceIds.has(a.invoiceId)).reduce((s, a) => s + a.amount, 0),
              badge: undefined,
              onOpen: () => navigate("/accounts/receipts"),
            }))}
          />
        </div>

        {/* Activity timeline */}
        <Card className="h-fit">
          <CardContent className="py-4">
            <h3 className="mb-4 text-sm font-semibold text-text">Activity Timeline</h3>
            {timelineEvents.length === 0 ? (
              <p className="text-sm text-text-muted">No activity yet.</p>
            ) : (
              <ol className="flex flex-col gap-4">
                {timelineEvents.map((event) => {
                  const user = users.find((u) => u.id === event.userId)
                  return (
                    <li key={event.id} className="flex gap-3">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[10px] font-semibold text-primary">{initials(user?.name ?? "SY")}</div>
                      <div>
                        <p className="text-sm text-text">{event.summary}</p>
                        <p className="text-xs text-text-muted">
                          {user?.name ?? "System"} • {formatDateTime(event.timestamp)}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <MaterialStatusDialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen} salesOrder={so} />
      <PurchaseOrderForm open={poFormOpen} onOpenChange={setPoFormOpen} salesOrderId={so.id} />
      <DispatchForm open={dispatchFormOpen} onOpenChange={setDispatchFormOpen} salesOrder={so} />
      <InvoiceCreateDialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen} salesOrder={so} />
      {so.customerPoFile && <DocumentPreview open={previewOpen} onOpenChange={setPreviewOpen} file={so.customerPoFile} />}
    </div>
  )
}

function Fact({ label, value, danger }: { label: string; value: ReactNode; danger?: boolean }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</p>
      <p className={`mt-1 text-sm font-medium ${danger ? "text-danger" : "text-text"}`}>{value}</p>
    </div>
  )
}

function SummaryStat({ label, value, tone }: { label: string; value: number; tone?: "success" | "danger" }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">{label}</p>
      <p className={`mt-1 text-lg font-bold ${tone === "success" ? "text-success" : tone === "danger" ? "text-danger" : "text-text"}`}>{formatINR(value, false)}</p>
    </div>
  )
}

function StageIcon({ status }: { status: StageStatus }) {
  if (status === "completed") return <CheckCircle2 className="h-7 w-7 shrink-0 text-primary" />
  if (status === "current")
    return (
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
        <span className="absolute h-7 w-7 animate-ping rounded-full bg-primary/30" />
        <Circle className="relative h-7 w-7 fill-surface text-primary" strokeWidth={2} />
      </span>
    )
  return <Circle className="h-7 w-7 shrink-0 text-border" strokeWidth={1.5} />
}

interface LinkedRow {
  id: string
  label: string
  sub: string
  amount?: number
  badge?: ReactNode
  onOpen?: () => void
}

function LinkedCard({ icon, title, rows, emptyLabel }: { icon: ReactNode; title: string; rows: LinkedRow[]; emptyLabel: string }) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="flex items-center gap-2 border-b border-border px-5 py-3">
          <span className="text-text-muted">{icon}</span>
          <h3 className="text-sm font-semibold text-text">{title}</h3>
          <Badge variant="neutral">{rows.length}</Badge>
        </div>
        {rows.length === 0 ? (
          <p className="px-5 py-4 text-sm text-text-muted">{emptyLabel}</p>
        ) : (
          <div className="divide-y divide-border">
            {rows.map((row) => (
              <div key={row.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text">{row.label}</p>
                  <p className="truncate text-xs text-text-muted">{row.sub}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  {row.amount !== undefined && <span className="text-sm font-medium text-text">{formatINR(row.amount, false)}</span>}
                  {row.badge}
                  {row.onOpen && (
                    <Button size="sm" variant="ghost" className="shrink-0" onClick={row.onOpen}>
                      Open
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
