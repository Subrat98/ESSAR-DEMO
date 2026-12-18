import { Download, FileText, Mail, MapPin, Phone, Plus } from "lucide-react"
import { type ReactNode, useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { StatusBadge } from "@/components/StatusBadge"
import { formatDate, formatINR, relativeTime } from "@/lib/formatters"
import { buildLedgerEntries, buildStatement, outstandingBalance } from "@/lib/ledger"
import { useAppStore } from "@/store"
import { CustomerForm } from "./CustomerForm"
import { FollowUpDialog } from "@/features/sales/FollowUpDialog"
import { useShallow } from "zustand/react/shallow"

export function CustomerDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const customer = useAppStore((s) => s.customers.find((c) => c.id === id))
  const users = useAppStore((s) => s.users)
  const quotations = useAppStore(useShallow((s) => s.quotations.filter((q) => q.customerId === id)))
  const salesOrders = useAppStore(useShallow((s) => s.salesOrders.filter((so) => so.customerId === id)))
  const invoices = useAppStore(useShallow((s) => s.invoices.filter((i) => i.customerId === id)))
  const receipts = useAppStore(useShallow((s) => s.receipts.filter((r) => r.customerId === id)))
  const allInvoices = useAppStore((s) => s.invoices)
  const allCreditNotes = useAppStore((s) => s.creditNotes)
  const allReceipts = useAppStore((s) => s.receipts)
  const followUps = useAppStore(useShallow((s) => s.followUps.filter((f) => f.customerId === id)))
  const [editOpen, setEditOpen] = useState(false)
  const [followUpOpen, setFollowUpOpen] = useState(false)

  const outstanding = useMemo(() => {
    if (!id) return 0
    return outstandingBalance(buildLedgerEntries(id, allInvoices, allCreditNotes, allReceipts))
  }, [id, allInvoices, allCreditNotes, allReceipts])

  const statement = useMemo(() => {
    if (!id) return null
    const entries = buildLedgerEntries(id, allInvoices, allCreditNotes, allReceipts)
    const from = new Date(Date.now() - 180 * 86400000).toISOString().slice(0, 10)
    const to = new Date().toISOString().slice(0, 10)
    return buildStatement(entries, from, to)
  }, [id, allInvoices, allCreditNotes, allReceipts])

  if (!customer) {
    return <EmptyState title="Customer not found" description="This customer may have been removed." />
  }

  const employee = users.find((u) => u.id === customer.assignedEmployeeId)
  const documents = salesOrders.filter((so) => so.customerPoFile)

  return (
    <div>
      <PageHeader
        title={customer.name}
        description={customer.industry}
        actions={
          <>
            <Button variant="secondary" onClick={() => setFollowUpOpen(true)}>
              <Plus className="h-4 w-4" /> Log Follow-up
            </Button>
            <Button onClick={() => setEditOpen(true)}>Edit Customer</Button>
          </>
        }
      />

      <Card className="mb-6">
        <CardContent className="grid grid-cols-2 gap-4 py-5 sm:grid-cols-4">
          <Fact label="GSTIN" value={customer.gstin} />
          <Fact label="PAN" value={customer.pan} />
          <Fact label="Credit Terms" value={`${customer.creditDays} days / ${formatINR(customer.creditLimit, false)}`} />
          <Fact label="Outstanding" value={formatINR(outstanding, false)} danger={outstanding > 0} />
          <Fact label="State" value={customer.billingAddress.state} />
          <Fact label="Sales Employee" value={employee?.name ?? "—"} />
          <Fact label="Contact" value={customer.contacts[0]?.name ?? "—"} />
          <Fact label="Phone" value={customer.contacts[0]?.phone ?? "—"} />
        </CardContent>
      </Card>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="quotations">Quotations ({quotations.length})</TabsTrigger>
          <TabsTrigger value="orders">Sales Orders ({salesOrders.length})</TabsTrigger>
          <TabsTrigger value="invoices">Invoices ({invoices.length})</TabsTrigger>
          <TabsTrigger value="payments">Payments ({receipts.length})</TabsTrigger>
          <TabsTrigger value="ledger">Ledger</TabsTrigger>
          <TabsTrigger value="documents">Documents ({documents.length})</TabsTrigger>
          <TabsTrigger value="followups">Follow-ups ({followUps.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardContent className="grid grid-cols-1 gap-6 py-5 sm:grid-cols-2">
              <div>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-text">
                  <MapPin className="h-4 w-4 text-text-muted" /> Billing Address
                </p>
                <p className="text-sm text-text-muted">
                  {customer.billingAddress.line1}
                  {customer.billingAddress.line2 ? `, ${customer.billingAddress.line2}` : ""}
                  <br />
                  {customer.billingAddress.city}, {customer.billingAddress.state} - {customer.billingAddress.pincode}
                </p>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-text">Contact Person</p>
                <p className="flex items-center gap-2 text-sm text-text-muted">
                  <Phone className="h-3.5 w-3.5" /> {customer.contacts[0]?.phone}
                </p>
                <p className="mt-1 flex items-center gap-2 text-sm text-text-muted">
                  <Mail className="h-3.5 w-3.5" /> {customer.contacts[0]?.email}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quotations">
          <ListCard
            empty="No quotations yet."
            rows={quotations.map((q) => ({
              id: q.id,
              left: q.number,
              middle: formatDate(q.date),
              right: <StatusBadge status={q.status} />,
              onClick: () => navigate(`/sales/quotations/${q.id}`),
            }))}
          />
        </TabsContent>

        <TabsContent value="orders">
          <ListCard
            empty="No Sales Orders yet."
            rows={salesOrders.map((so) => ({
              id: so.id,
              left: so.number,
              middle: formatINR(so.customerPoValue, false),
              right: <StatusBadge status={so.materialStatus} />,
              onClick: () => navigate(`/sales-orders/${so.id}`),
            }))}
          />
        </TabsContent>

        <TabsContent value="invoices">
          <ListCard
            empty="No invoices yet."
            rows={invoices.map((inv) => ({
              id: inv.id,
              left: inv.number,
              middle: formatINR(inv.totals.grandTotal, false),
              right: <StatusBadge status={inv.status} />,
              onClick: () => navigate(`/accounts/invoices/${inv.id}`),
            }))}
          />
        </TabsContent>

        <TabsContent value="payments">
          <ListCard
            empty="No payments recorded yet."
            rows={receipts.map((r) => ({
              id: r.id,
              left: r.number,
              middle: `${r.mode} · ${formatDate(r.date)}`,
              right: <span className="font-medium text-success">{formatINR(r.amount, false)}</span>,
            }))}
          />
        </TabsContent>

        <TabsContent value="ledger">
          <Card>
            <CardContent className="py-4">
              {!statement || statement.rows.length === 0 ? (
                <EmptyState title="No ledger activity in the last 180 days" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-text-muted">
                        <th className="py-2">Date</th>
                        <th>Description</th>
                        <th className="text-right">Debit</th>
                        <th className="text-right">Credit</th>
                        <th className="text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-border">
                        <td className="py-2 text-text-muted" colSpan={4}>
                          Opening Balance
                        </td>
                        <td className="text-right font-medium">{formatINR(statement.openingBalance, false)}</td>
                      </tr>
                      {statement.rows.map((r) => (
                        <tr key={r.id} className="border-b border-border last:border-0">
                          <td className="py-2 text-text-muted">{formatDate(r.date)}</td>
                          <td>{r.description}</td>
                          <td className="text-right">{r.debit ? formatINR(r.debit, false) : "—"}</td>
                          <td className="text-right">{r.credit ? formatINR(r.credit, false) : "—"}</td>
                          <td className="text-right font-medium">{formatINR(r.balance, false)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="mt-3 flex justify-end">
                <Button variant="secondary" size="sm" onClick={() => navigate(`/accounts/ledger?customerId=${customer.id}`)}>
                  Open full statement
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          {documents.length === 0 ? (
            <EmptyState title="No documents uploaded" description="Customer PO files uploaded on Sales Orders will appear here." />
          ) : (
            <div className="flex flex-col gap-2">
              {documents.map((so) => (
                <Card key={so.id}>
                  <CardContent className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text">{so.customerPoFile!.name}</p>
                        <p className="truncate text-xs text-text-muted">Attached to {so.number}</p>
                      </div>
                    </div>
                    <a href={so.customerPoFile!.dataUrl} download={so.customerPoFile!.name} className="shrink-0">
                      <Button variant="ghost" size="icon">
                        <Download className="h-4 w-4" />
                      </Button>
                    </a>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="followups">
          {followUps.length === 0 ? (
            <EmptyState title="No follow-ups logged" actionLabel="Log Follow-up" onAction={() => setFollowUpOpen(true)} />
          ) : (
            <div className="flex flex-col gap-3">
              {followUps
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((f) => (
                  <Card key={f.id}>
                    <CardContent className="py-3">
                      <div className="mb-1 flex items-center gap-2">
                        <Badge variant="info" className="capitalize">
                          {f.type}
                        </Badge>
                        <span className="text-xs text-text-muted">{relativeTime(f.date)}</span>
                      </div>
                      <p className="text-sm text-text">{f.notes}</p>
                      {f.nextFollowUpDate && <p className="mt-1 text-xs text-text-muted">Next follow-up: {formatDate(f.nextFollowUpDate)}</p>}
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <CustomerForm open={editOpen} onOpenChange={setEditOpen} customer={customer} />
      {id && <FollowUpDialog open={followUpOpen} onOpenChange={setFollowUpOpen} customerId={id} />}
    </div>
  )
}

function Fact({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-text-muted">{label}</p>
      <p className={`mt-0.5 text-sm font-semibold ${danger ? "text-danger" : "text-text"}`}>{value}</p>
    </div>
  )
}

function ListCard({
  rows,
  empty,
}: {
  rows: { id: string; left: string; middle: string; right: ReactNode; onClick?: () => void }[]
  empty: string
}) {
  if (rows.length === 0) return <EmptyState title={empty} />
  return (
    <Card>
      <CardContent className="divide-y divide-border p-0">
        {rows.map((r) => (
          <button
            key={r.id}
            onClick={r.onClick}
            disabled={!r.onClick}
            className="flex w-full items-center justify-between px-5 py-3 text-left hover:bg-surface-muted disabled:cursor-default disabled:hover:bg-transparent"
          >
            <span className="font-medium text-primary">{r.left}</span>
            <span className="text-sm text-text-muted">{r.middle}</span>
            {r.right}
          </button>
        ))}
      </CardContent>
    </Card>
  )
}
