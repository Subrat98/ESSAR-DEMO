import { nanoid } from "nanoid"
import type { StateCreator } from "zustand"
import { computeTotals } from "@/lib/gst"
import type { AppState, AccountsSlice } from "../types"

export const createAccountsSlice: StateCreator<AppState, [], [], AccountsSlice> = (set, get) => ({
  invoices: [],
  creditNotes: [],
  receipts: [],

  createInvoice: (data) => {
    const so = get().salesOrders.find((x) => x.id === data.salesOrderId)
    if (!so) throw new Error("Sales Order not found")
    const customer = get().customers.find((c) => c.id === so.customerId)
    if (!customer) throw new Error("Customer not found")
    const totals = computeTotals(so.items, get().company.state, customer.billingAddress.state)
    const now = new Date().toISOString()
    const invoice = {
      id: nanoid(8),
      number: get().generateNumber(data.type === "proforma" ? "proforma_invoice" : "tax_invoice", new Date(data.date)),
      type: data.type,
      salesOrderId: so.id,
      customerId: so.customerId,
      dispatchId: data.dispatchId,
      date: data.date,
      dueDate: new Date(new Date(data.date).getTime() + customer.creditDays * 86400000).toISOString().slice(0, 10),
      items: so.items,
      totals,
      status: "unpaid" as const,
      createdAt: now,
      updatedAt: now,
    }
    set((s) => ({ invoices: [invoice, ...s.invoices] }))
    get().logAudit(
      "Accounts",
      "create",
      invoice.id,
      invoice.number,
      `${data.type === "proforma" ? "Proforma Invoice" : "Tax Invoice"} ${invoice.number} generated for ${so.number}`,
    )
    return invoice
  },

  createCreditNote: (data) => {
    const invoice = get().invoices.find((i) => i.id === data.invoiceId)
    if (!invoice) throw new Error("Invoice not found")
    const cn = {
      id: nanoid(8),
      number: get().generateNumber("credit_note", new Date(data.date)),
      invoiceId: data.invoiceId,
      customerId: invoice.customerId,
      date: data.date,
      reason: data.reason,
      amount: data.amount,
      createdAt: new Date().toISOString(),
    }
    set((s) => ({ creditNotes: [cn, ...s.creditNotes] }))
    get().logAudit("Accounts", "create", cn.id, cn.number, `Credit Note ${cn.number} issued against ${invoice.number}`)
    get()._recomputeInvoiceStatus(data.invoiceId)
    return cn
  },

  recordReceipt: (data) => {
    const receipt = {
      id: nanoid(8),
      number: get().generateNumber("receipt", new Date(data.date)),
      ...data,
      amount: data.allocations.reduce((sum, a) => sum + a.amount, 0),
      createdAt: new Date().toISOString(),
    }
    set((s) => ({ receipts: [receipt, ...s.receipts] }))
    const customer = get().customers.find((c) => c.id === data.customerId)
    get().logAudit("Accounts", "create", receipt.id, receipt.number, `Payment Receipt ${receipt.number} recorded for ${customer?.name ?? "customer"}`)
    for (const alloc of data.allocations) get()._recomputeInvoiceStatus(alloc.invoiceId)
    return receipt
  },

  // Internal helper, not part of the public slice type — recomputes one invoice's status
  // from its current outstanding balance whenever a receipt or credit note touches it.
  _recomputeInvoiceStatus: (invoiceId: string) => {
    const { invoices, receipts, creditNotes } = get()
    const invoice = invoices.find((i) => i.id === invoiceId)
    if (!invoice || invoice.type !== "tax") return
    const allocated = receipts.reduce((sum, r) => sum + r.allocations.filter((a) => a.invoiceId === invoiceId).reduce((s, a) => s + a.amount, 0), 0)
    const credited = creditNotes.filter((cn) => cn.invoiceId === invoiceId).reduce((sum, cn) => sum + cn.amount, 0)
    const outstanding = Math.round((invoice.totals.grandTotal - allocated - credited) * 100) / 100
    const overdue = outstanding > 0.5 && new Date(invoice.dueDate) < new Date()
    const status = outstanding <= 0.5 ? "paid" : overdue ? "overdue" : outstanding < invoice.totals.grandTotal - 0.5 ? "partially_paid" : "unpaid"
    set((s) => ({ invoices: s.invoices.map((i) => (i.id === invoiceId ? { ...i, status, updatedAt: new Date().toISOString() } : i)) }))
  },

  recomputeAllInvoiceStatuses: () => {
    for (const inv of get().invoices) {
      if (inv.type === "tax") get()._recomputeInvoiceStatus(inv.id)
    }
  },
})
