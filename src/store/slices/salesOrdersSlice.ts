import { nanoid } from "nanoid"
import type { StateCreator } from "zustand"
import { computeTotals } from "@/lib/gst"
import type { AppState, SalesOrdersSlice } from "../types"

export const createSalesOrdersSlice: StateCreator<AppState, [], [], SalesOrdersSlice> = (set, get) => ({
  salesOrders: [],

  createSalesOrder: (data) => {
    const now = new Date().toISOString()
    const customer = get().customers.find((c) => c.id === data.customerId)
    const totals = customer ? computeTotals(data.items, get().company.state, customer.billingAddress.state) : undefined
    const so = {
      id: nanoid(8),
      number: get().generateNumber("sales_order", new Date(data.customerPoDate)),
      customerId: data.customerId,
      quotationId: data.quotationId,
      customerPoNumber: data.customerPoNumber,
      customerPoDate: data.customerPoDate,
      customerPoValue: totals?.grandTotal ?? 0,
      expectedDeliveryDate: data.expectedDeliveryDate,
      customerPoFile: data.customerPoFile,
      items: data.items,
      materialStatus: "order_placed" as const,
      statusLog: [
        {
          id: nanoid(8),
          status: "order_placed" as const,
          date: new Date().toISOString().slice(0, 10),
          userId: data.ownerEmployeeId,
          remarks: "Customer PO approved, Sales Order generated.",
        },
      ],
      ownerEmployeeId: data.ownerEmployeeId,
      closed: false,
      createdAt: now,
      updatedAt: now,
    }
    set((s) => ({ salesOrders: [so, ...s.salesOrders] }))
    get().logAudit("Sales Orders", "create", so.id, so.number, `Sales Order ${so.number} generated from PO ${so.customerPoNumber}`)
    return so
  },

  updateMaterialStatus: (soId, status, userId, remarks) => {
    const logEntry = {
      id: nanoid(8),
      status,
      date: new Date().toISOString().slice(0, 10),
      userId,
      remarks,
    }
    set((s) => ({
      salesOrders: s.salesOrders.map((so) =>
        so.id === soId
          ? { ...so, materialStatus: status, statusLog: [...so.statusLog, logEntry], updatedAt: new Date().toISOString() }
          : so,
      ),
    }))
    const so = get().salesOrders.find((x) => x.id === soId)
    get().logAudit("Sales Orders", "status_change", soId, so?.number, `Material status changed to "${status.replace("_", " ")}"`)
  },

  attachCustomerPoFile: (soId, file) => {
    set((s) => ({ salesOrders: s.salesOrders.map((so) => (so.id === soId ? { ...so, customerPoFile: file } : so)) }))
    const so = get().salesOrders.find((x) => x.id === soId)
    get().logAudit("Sales Orders", "update", soId, so?.number, "Customer PO document uploaded")
  },

  closeSalesOrder: (soId) => {
    set((s) => ({ salesOrders: s.salesOrders.map((so) => (so.id === soId ? { ...so, closed: true } : so)) }))
    const so = get().salesOrders.find((x) => x.id === soId)
    get().logAudit("Sales Orders", "status_change", soId, so?.number, "Sales Order marked closed")
  },
})
