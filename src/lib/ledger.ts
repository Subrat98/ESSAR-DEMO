import type { CreditNote, Invoice, LedgerEntry, Receipt } from "@/types"
import { round2 } from "./gst"

/** Derives ledger entries for one customer from invoices, credit notes and receipts. Never hand-entered. */
export function buildLedgerEntries(
  customerId: string,
  invoices: Invoice[],
  creditNotes: CreditNote[],
  receipts: Receipt[],
): LedgerEntry[] {
  const entries: LedgerEntry[] = []

  for (const inv of invoices) {
    if (inv.customerId !== customerId || inv.type !== "tax") continue
    entries.push({
      id: `le-inv-${inv.id}`,
      customerId,
      date: inv.date,
      type: "invoice",
      refId: inv.id,
      refNumber: inv.number,
      description: `Tax Invoice ${inv.number}`,
      debit: inv.totals.grandTotal,
      credit: 0,
    })
  }

  for (const cn of creditNotes) {
    if (cn.customerId !== customerId) continue
    entries.push({
      id: `le-cn-${cn.id}`,
      customerId,
      date: cn.date,
      type: "credit_note",
      refId: cn.id,
      refNumber: cn.number,
      description: `Credit Note ${cn.number}`,
      debit: 0,
      credit: cn.amount,
    })
  }

  for (const rc of receipts) {
    if (rc.customerId !== customerId) continue
    entries.push({
      id: `le-rc-${rc.id}`,
      customerId,
      date: rc.date,
      type: "receipt",
      refId: rc.id,
      refNumber: rc.number,
      description: `Payment Receipt ${rc.number} (${rc.mode})`,
      debit: 0,
      credit: rc.amount,
    })
  }

  return entries.sort((a, b) => a.date.localeCompare(b.date))
}

export interface LedgerStatementRow extends LedgerEntry {
  balance: number
}

export interface LedgerStatement {
  openingBalance: number
  rows: LedgerStatementRow[]
  closingBalance: number
}

/** Builds a date-ranged statement with running balance, carrying forward an opening balance. */
export function buildStatement(entries: LedgerEntry[], fromISO: string, toISO: string): LedgerStatement {
  const before = entries.filter((e) => e.date < fromISO)
  const within = entries.filter((e) => e.date >= fromISO && e.date <= toISO)

  const openingBalance = round2(before.reduce((sum, e) => sum + e.debit - e.credit, 0))

  let running = openingBalance
  const rows: LedgerStatementRow[] = within.map((e) => {
    running = round2(running + e.debit - e.credit)
    return { ...e, balance: running }
  })

  return { openingBalance, rows, closingBalance: running }
}

/** Total outstanding (debit - credit) for a customer across all entries to date. */
export function outstandingBalance(entries: LedgerEntry[]): number {
  return round2(entries.reduce((sum, e) => sum + e.debit - e.credit, 0))
}

/** Amount of a specific tax invoice still outstanding, after allocations and credit notes. */
export function invoiceOutstanding(invoice: Invoice, receipts: Receipt[], creditNotes: CreditNote[]): number {
  const allocated = receipts.reduce((sum, r) => {
    const alloc = r.allocations.find((a) => a.invoiceId === invoice.id)
    return sum + (alloc?.amount ?? 0)
  }, 0)
  const credited = creditNotes
    .filter((cn) => cn.invoiceId === invoice.id)
    .reduce((sum, cn) => sum + cn.amount, 0)
  return round2(invoice.totals.grandTotal - allocated - credited)
}
