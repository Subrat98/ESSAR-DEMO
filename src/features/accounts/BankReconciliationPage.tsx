import { CheckCircle2, Upload } from "lucide-react"
import { type ChangeEvent, useEffect, useState } from "react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { PageHeader } from "@/components/PageHeader"
import { formatDate, formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"

interface BankRow {
  date: string
  description: string
  reference: string
  amount: number
}

interface MatchedRow extends BankRow {
  receiptNumber?: string
  customerName?: string
  confirmed: boolean
}

function parseCsv(text: string): BankRow[] {
  const lines = text.trim().split("\n").slice(1)
  return lines.map((line) => {
    const match = line.match(/^([^,]+),"([^"]*)",([^,]+),([0-9.]+)$/)
    if (!match) return { date: "", description: line, reference: "", amount: 0 }
    const [, date, description, reference, amount] = match
    return { date, description, reference, amount: Number(amount) }
  })
}

export function BankReconciliationPage() {
  const receipts = useAppStore((s) => s.receipts)
  const customers = useAppStore((s) => s.customers)
  const [rows, setRows] = useState<MatchedRow[]>([])
  const [loaded, setLoaded] = useState(false)

  function matchRows(bankRows: BankRow[]): MatchedRow[] {
    return bankRows.map((row) => {
      const byRef = receipts.find((r) => r.referenceNo === row.reference)
      const byAmount = !byRef ? receipts.find((r) => Math.abs(r.amount - row.amount) < 1 && r.date === row.date) : undefined
      const receipt = byRef ?? byAmount
      return {
        ...row,
        receiptNumber: receipt?.number,
        customerName: receipt ? customers.find((c) => c.id === receipt.customerId)?.name : undefined,
        confirmed: false,
      }
    })
  }

  async function loadSample() {
    const res = await fetch("/sample-bank-statement.csv")
    const text = await res.text()
    setRows(matchRows(parseCsv(text)))
    setLoaded(true)
  }

  useEffect(() => {
    loadSample()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setRows(matchRows(parseCsv(String(reader.result))))
      toast.success("Bank statement loaded")
    }
    reader.readAsText(file)
  }

  function confirmRow(idx: number) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, confirmed: true } : r)))
    toast.success("Match confirmed")
  }

  const matchedCount = rows.filter((r) => r.receiptNumber).length

  return (
    <div>
      <PageHeader
        title="Bank Reconciliation"
        description="Simulation of a future bank / payment-gateway API integration — upload a statement and auto-match credits to receipts by reference and amount."
        actions={
          <label>
            <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
            <Button asChild variant="secondary">
              <span>
                <Upload className="h-4 w-4" /> Upload Statement (CSV)
              </span>
            </Button>
          </label>
        }
      />

      <Card className="mb-4 border-dashed">
        <CardContent className="py-3 text-sm text-text-muted">
          This is a <span className="font-medium text-text">simulated</span> reconciliation against a sample CSV (
          <code className="rounded bg-surface-muted px-1 py-0.5 text-xs">sample-bank-statement.csv</code>). In production this screen would call the bank's statement API directly.
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <h3 className="text-sm font-semibold text-text">Bank Credits</h3>
            <Badge variant="neutral">
              {matchedCount} / {rows.length} matched
            </Badge>
          </div>
          {!loaded ? (
            <p className="px-5 py-8 text-center text-sm text-text-muted">Loading statement...</p>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-xs uppercase tracking-wide text-text-muted">
                <tr>
                  <th className="px-5 py-2.5 text-left">Date</th>
                  <th className="px-5 py-2.5 text-left">Description</th>
                  <th className="px-5 py-2.5 text-left">Reference</th>
                  <th className="px-5 py-2.5 text-right">Amount</th>
                  <th className="px-5 py-2.5 text-left">Matched Receipt</th>
                  <th className="px-5 py-2.5 text-left">Status</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx} className="border-t border-border">
                    <td className="px-5 py-2.5 text-text-muted">{row.date ? formatDate(row.date) : "—"}</td>
                    <td className="px-5 py-2.5">{row.description}</td>
                    <td className="px-5 py-2.5 text-text-muted">{row.reference}</td>
                    <td className="px-5 py-2.5 text-right font-medium">{formatINR(row.amount, false)}</td>
                    <td className="px-5 py-2.5">{row.receiptNumber ? `${row.receiptNumber} — ${row.customerName}` : <span className="text-text-muted">No match</span>}</td>
                    <td className="px-5 py-2.5">
                      {row.confirmed ? (
                        <Badge variant="success">Confirmed</Badge>
                      ) : row.receiptNumber ? (
                        <Badge variant="info">Auto-matched</Badge>
                      ) : (
                        <Badge variant="warning">Unmatched</Badge>
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      {row.receiptNumber && !row.confirmed && (
                        <Button size="sm" variant="ghost" onClick={() => confirmRow(idx)}>
                          <CheckCircle2 className="h-4 w-4" /> Confirm
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
