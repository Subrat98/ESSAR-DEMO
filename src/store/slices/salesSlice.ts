import { nanoid } from "nanoid"
import type { StateCreator } from "zustand"
import type { AppState, SalesSlice } from "../types"

export const createSalesSlice: StateCreator<AppState, [], [], SalesSlice> = (set, get) => ({
  quotations: [],
  salesTargets: [],
  followUps: [],

  createQuotation: (data) => {
    const now = new Date().toISOString()
    const quotation = {
      id: nanoid(8),
      number: get().generateNumber("quotation", new Date(data.date)),
      ...data,
      status: "draft" as const,
      createdAt: now,
      updatedAt: now,
    }
    set((s) => ({ quotations: [quotation, ...s.quotations] }))
    const customer = get().customers.find((c) => c.id === data.customerId)
    get().logAudit("Sales", "create", quotation.id, quotation.number, `Quotation ${quotation.number} created for ${customer?.name ?? "customer"}`)
    return quotation
  },

  updateQuotation: (id, patch) => {
    set((s) => ({
      quotations: s.quotations.map((q) => (q.id === id ? { ...q, ...patch, updatedAt: new Date().toISOString() } : q)),
    }))
    const q = get().quotations.find((x) => x.id === id)
    get().logAudit("Sales", "update", id, q?.number, "Quotation updated")
  },

  setQuotationStatus: (id, status) => {
    set((s) => ({
      quotations: s.quotations.map((q) => (q.id === id ? { ...q, status, updatedAt: new Date().toISOString() } : q)),
    }))
    const q = get().quotations.find((x) => x.id === id)
    get().logAudit("Sales", "status_change", id, q?.number, `Quotation status changed to "${status}"`)
  },

  duplicateQuotation: (id) => {
    const original = get().quotations.find((q) => q.id === id)
    if (!original) throw new Error("Quotation not found")
    const now = new Date().toISOString()
    const copy = {
      ...original,
      id: nanoid(8),
      number: get().generateNumber("quotation", new Date()),
      status: "draft" as const,
      duplicatedFromId: original.id,
      convertedToSalesOrderId: undefined,
      createdAt: now,
      updatedAt: now,
    }
    set((s) => ({ quotations: [copy, ...s.quotations] }))
    get().logAudit("Sales", "create", copy.id, copy.number, `Quotation ${copy.number} duplicated from ${original.number}`)
    return copy
  },

  convertQuotationToSalesOrder: (quotationId, details) => {
    const quotation = get().quotations.find((q) => q.id === quotationId)
    if (!quotation) throw new Error("Quotation not found")
    const so = get().createSalesOrder({
      customerId: quotation.customerId,
      quotationId: quotation.id,
      customerPoNumber: details.customerPoNumber,
      customerPoDate: details.customerPoDate,
      expectedDeliveryDate: details.expectedDeliveryDate,
      items: quotation.items,
      ownerEmployeeId: quotation.ownerEmployeeId,
      customerPoFile: details.customerPoFile,
    })
    set((s) => ({
      quotations: s.quotations.map((q) =>
        q.id === quotationId ? { ...q, status: "won" as const, convertedToSalesOrderId: so.id, updatedAt: new Date().toISOString() } : q,
      ),
    }))
    get().logAudit("Sales Orders", "create", so.id, so.number, `Sales Order ${so.number} generated from Quotation ${quotation.number}`)
    return so
  },

  upsertSalesTarget: (employeeId, year, month, targetAmount) => {
    set((s) => {
      const existing = s.salesTargets.find((t) => t.employeeId === employeeId && t.year === year && t.month === month)
      if (existing) {
        return { salesTargets: s.salesTargets.map((t) => (t.id === existing.id ? { ...t, targetAmount } : t)) }
      }
      return { salesTargets: [...s.salesTargets, { id: nanoid(8), employeeId, year, month, targetAmount }] }
    })
    get().logAudit("Sales", "update", employeeId, undefined, `Sales target set for ${month}/${year}: ${targetAmount}`)
  },

  addFollowUp: (data) => {
    const followUp = { ...data, id: nanoid(8), createdAt: new Date().toISOString() }
    set((s) => ({ followUps: [followUp, ...s.followUps] }))
    get().logAudit("Sales", "create", followUp.id, undefined, "Customer follow-up logged")
    return followUp
  },
})
