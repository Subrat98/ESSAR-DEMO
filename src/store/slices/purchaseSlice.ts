import { nanoid } from "nanoid"
import type { StateCreator } from "zustand"
import type { AppState, PurchaseSlice } from "../types"

export const createPurchaseSlice: StateCreator<AppState, [], [], PurchaseSlice> = (set, get) => ({
  purchaseOrders: [],
  debitNotes: [],

  createPurchaseOrder: (data) => {
    const now = new Date().toISOString()
    const po = {
      id: nanoid(8),
      number: get().generateNumber("purchase_order", new Date(data.orderDate)),
      vendorId: data.vendorId,
      salesOrderId: data.salesOrderId,
      orderDate: data.orderDate,
      expectedDeliveryDate: data.expectedDeliveryDate,
      items: data.items,
      status: "draft" as const,
      createdAt: now,
      updatedAt: now,
    }
    set((s) => ({ purchaseOrders: [po, ...s.purchaseOrders] }))
    const vendor = get().vendors.find((v) => v.id === data.vendorId)
    get().logAudit("Purchase", "create", po.id, po.number, `Vendor PO ${po.number} raised on ${vendor?.name ?? "vendor"}`)
    return po
  },

  updatePurchaseOrderStatus: (poId, status) => {
    set((s) => ({
      purchaseOrders: s.purchaseOrders.map((po) => (po.id === poId ? { ...po, status, updatedAt: new Date().toISOString() } : po)),
    }))
    const po = get().purchaseOrders.find((x) => x.id === poId)
    get().logAudit("Purchase", "status_change", poId, po?.number, `Purchase Order status changed to "${status.replace("_", " ")}"`)
  },

  createDebitNote: (data) => {
    const dn = { ...data, id: nanoid(8), number: get().generateNumber("debit_note", new Date(data.date)), createdAt: new Date().toISOString() }
    set((s) => ({ debitNotes: [dn, ...s.debitNotes] }))
    get().logAudit("Purchase", "create", dn.id, dn.number, `Debit Note ${dn.number} raised`)
    return dn
  },
})
