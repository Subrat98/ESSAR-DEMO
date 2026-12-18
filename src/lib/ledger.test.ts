import { describe, expect, it } from "vitest"
import { buildLedgerEntries, buildStatement, invoiceOutstanding, outstandingBalance } from "./ledger"
import type { CreditNote, Invoice, LineItemTotals, Receipt } from "@/types"

function totals(grandTotal: number): LineItemTotals {
  const taxableValue = round(grandTotal / 1.18)
  const tax = round(grandTotal - taxableValue)
  return { subtotal: taxableValue, discountTotal: 0, taxableValue, cgst: round(tax / 2), sgst: round(tax / 2), igst: 0, roundOff: 0, grandTotal, taxType: "CGST_SGST" }
}
function round(n: number) {
  return Math.round(n * 100) / 100
}

function invoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: "inv-1",
    number: "ESC/TI/2026-27/0001",
    type: "tax",
    salesOrderId: "so-1",
    customerId: "cust-1",
    date: "2026-01-10",
    dueDate: "2026-02-09",
    items: [],
    totals: totals(11800),
    status: "unpaid",
    createdAt: "2026-01-10T00:00:00.000Z",
    updatedAt: "2026-01-10T00:00:00.000Z",
    ...overrides,
  }
}

describe("buildLedgerEntries + buildStatement", () => {
  it("derives a running balance from invoices, credit notes and receipts only (never hand-entered)", () => {
    const invoices: Invoice[] = [invoice({ id: "inv-1", date: "2026-01-10", totals: totals(11800) }), invoice({ id: "inv-2", number: "ESC/TI/2026-27/0002", date: "2026-02-05", totals: totals(5900) })]
    const creditNotes: CreditNote[] = [{ id: "cn-1", number: "ESC/CN/2026-27/0001", invoiceId: "inv-1", customerId: "cust-1", date: "2026-01-20", reason: "Rate correction", amount: 800, createdAt: "2026-01-20T00:00:00.000Z" }]
    const receipts: Receipt[] = [
      { id: "rc-1", number: "ESC/RC/2026-27/0001", customerId: "cust-1", date: "2026-01-25", mode: "NEFT", referenceNo: "REF1", bank: "HDFC", amount: 6000, allocations: [{ invoiceId: "inv-1", amount: 6000 }], createdAt: "2026-01-25T00:00:00.000Z" },
    ]

    const entries = buildLedgerEntries("cust-1", invoices, creditNotes, receipts)
    expect(entries).toHaveLength(4)
    expect(entries.map((e) => e.type)).toEqual(["invoice", "credit_note", "receipt", "invoice"])

    const statement = buildStatement(entries, "2026-01-01", "2026-01-31")
    expect(statement.openingBalance).toBe(0)
    // 11800 (invoice) - 800 (credit note) - 6000 (receipt) = 5000, within January only
    expect(statement.closingBalance).toBe(5000)

    const fullStatement = buildStatement(entries, "2026-01-01", "2026-02-28")
    expect(fullStatement.closingBalance).toBe(5000 + 5900)
    expect(outstandingBalance(entries)).toBe(fullStatement.closingBalance)
  })

  it("carries an opening balance forward for a statement range that starts mid-ledger", () => {
    const invoices: Invoice[] = [invoice({ id: "inv-1", date: "2026-01-05", totals: totals(10000) })]
    const receipts: Receipt[] = [
      { id: "rc-1", number: "ESC/RC/2026-27/0001", customerId: "cust-1", date: "2026-01-10", mode: "UPI", referenceNo: "REF2", bank: "ICICI", amount: 4000, allocations: [{ invoiceId: "inv-1", amount: 4000 }], createdAt: "2026-01-10T00:00:00.000Z" },
    ]
    const entries = buildLedgerEntries("cust-1", invoices, [], receipts)
    const statement = buildStatement(entries, "2026-02-01", "2026-02-28")
    expect(statement.openingBalance).toBe(6000)
    expect(statement.rows).toHaveLength(0)
    expect(statement.closingBalance).toBe(6000)
  })
})

describe("invoiceOutstanding — part-payment across multiple invoices", () => {
  it("allocates one receipt across two invoices and reduces each invoice's outstanding correctly", () => {
    const invA = invoice({ id: "inv-a", totals: totals(10000) })
    const invB = invoice({ id: "inv-b", number: "ESC/TI/2026-27/0002", totals: totals(5000) })

    // One receipt for 9000, split: 7000 against invA, 2000 against invB — a true multi-invoice part-payment.
    const receipts: Receipt[] = [
      {
        id: "rc-1",
        number: "ESC/RC/2026-27/0001",
        customerId: "cust-1",
        date: "2026-01-15",
        mode: "RTGS",
        referenceNo: "REF3",
        bank: "SBI",
        amount: 9000,
        allocations: [
          { invoiceId: "inv-a", amount: 7000 },
          { invoiceId: "inv-b", amount: 2000 },
        ],
        createdAt: "2026-01-15T00:00:00.000Z",
      },
    ]

    expect(invoiceOutstanding(invA, receipts, [])).toBe(3000)
    expect(invoiceOutstanding(invB, receipts, [])).toBe(3000)
  })

  it("accounts for credit notes alongside receipt allocations", () => {
    const inv = invoice({ id: "inv-1", totals: totals(10000) })
    const receipts: Receipt[] = [
      { id: "rc-1", number: "ESC/RC/2026-27/0001", customerId: "cust-1", date: "2026-01-15", mode: "Cheque", referenceNo: "REF4", bank: "Axis", amount: 4000, allocations: [{ invoiceId: "inv-1", amount: 4000 }], createdAt: "2026-01-15T00:00:00.000Z" },
    ]
    const creditNotes: CreditNote[] = [{ id: "cn-1", number: "ESC/CN/2026-27/0001", invoiceId: "inv-1", customerId: "cust-1", date: "2026-01-18", reason: "Short supply", amount: 1000, createdAt: "2026-01-18T00:00:00.000Z" }]

    expect(invoiceOutstanding(inv, receipts, creditNotes)).toBe(5000)
  })
})
