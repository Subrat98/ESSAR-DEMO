import { format, subMonths } from "date-fns"
import { Download, FileSpreadsheet } from "lucide-react"
import { useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"
import { buildLedgerEntries, buildStatement } from "@/lib/ledger"
import { exportDocumentToPDF, exportToExcel } from "@/lib/exporters"
import { amountInWords, formatDate, formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"

export function CustomerLedgerPage() {
  const [searchParams] = useSearchParams()
  const customers = useAppStore((s) => s.customers)
  const invoices = useAppStore((s) => s.invoices)
  const creditNotes = useAppStore((s) => s.creditNotes)
  const receipts = useAppStore((s) => s.receipts)
  const company = useAppStore((s) => s.company)

  const [customerId, setCustomerId] = useState(searchParams.get("customerId") ?? customers[0]?.id ?? "")
  const [from, setFrom] = useState(format(subMonths(new Date(), 6), "yyyy-MM-dd"))
  const [to, setTo] = useState(format(new Date(), "yyyy-MM-dd"))

  const customer = customers.find((c) => c.id === customerId)
  const statement = useMemo(() => {
    if (!customer) return undefined
    const entries = buildLedgerEntries(customer.id, invoices, creditNotes, receipts)
    return buildStatement(entries, from, to)
  }, [customer, invoices, creditNotes, receipts, from, to])

  return (
    <div>
      <PageHeader
        title="Customer Ledger"
        description="Opening balance, invoices, receipts and credit notes — derived automatically, never entered by hand."
        actions={
          customer && statement ? (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() =>
                  exportToExcel(
                    `ledger-${customer.name.replace(/\s+/g, "-")}`,
                    "Ledger",
                    statement.rows.map((r) => ({ Date: r.date, Description: r.description, Debit: r.debit, Credit: r.credit, Balance: r.balance })),
                  )
                }
              >
                <FileSpreadsheet className="h-4 w-4" /> Export Excel
              </Button>
              <Button
                onClick={() =>
                  exportDocumentToPDF({
                    company,
                    docTypeLabel: "Statement of Account",
                    docNumber: `${from} to ${to}`,
                    date: to,
                    billToName: customer.name,
                    billToGstin: customer.gstin,
                    billToAddress: customer.billingAddress,
                    items: statement.rows.map((r) => ({ description: r.description, hsnCode: "", qty: 1, unit: "", rate: r.debit || -r.credit, amount: r.balance })),
                    totalsRows: [
                      { label: "Opening Balance", value: statement.openingBalance },
                      { label: "Closing Balance", value: statement.closingBalance, emphasize: true },
                    ],
                    amountInWords: amountInWords(Math.abs(statement.closingBalance)),
                    filename: `ledger-${customer.name.replace(/\s+/g, "-")}`,
                  })
                }
              >
                <Download className="h-4 w-4" /> Download PDF
              </Button>
            </div>
          ) : undefined
        }
      />

      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-end gap-4 py-4">
          <div className="flex min-w-[220px] flex-col gap-1.5">
            <Label>Customer</Label>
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

      {!customer || !statement ? (
        <EmptyState title="Select a customer" description="Choose a customer above to view their statement." />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-text">{customer.name}</p>
                <p className="text-xs text-text-muted">
                  GSTIN {customer.gstin} · {customer.billingAddress.state}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">Closing Balance</p>
                <p className={`text-lg font-bold ${statement.closingBalance > 0 ? "text-danger" : "text-success"}`}>{formatINR(statement.closingBalance, false)}</p>
              </div>
            </div>
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-xs uppercase tracking-wide text-text-muted">
                <tr>
                  <th className="px-5 py-2.5 text-left">Date</th>
                  <th className="px-5 py-2.5 text-left">Description</th>
                  <th className="px-5 py-2.5 text-right">Debit</th>
                  <th className="px-5 py-2.5 text-right">Credit</th>
                  <th className="px-5 py-2.5 text-right">Balance</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-border bg-surface-muted/50">
                  <td className="px-5 py-2.5 text-text-muted" colSpan={4}>
                    Opening Balance
                  </td>
                  <td className="px-5 py-2.5 text-right font-medium">{formatINR(statement.openingBalance, false)}</td>
                </tr>
                {statement.rows.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-5 py-2.5 text-text-muted">{formatDate(row.date)}</td>
                    <td className="px-5 py-2.5">{row.description}</td>
                    <td className="px-5 py-2.5 text-right">{row.debit > 0 ? formatINR(row.debit, false) : "—"}</td>
                    <td className="px-5 py-2.5 text-right">{row.credit > 0 ? formatINR(row.credit, false) : "—"}</td>
                    <td className="px-5 py-2.5 text-right font-medium">{formatINR(row.balance, false)}</td>
                  </tr>
                ))}
                {statement.rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                      No transactions in this date range.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
