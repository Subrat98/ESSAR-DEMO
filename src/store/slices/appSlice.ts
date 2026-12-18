import type { StateCreator } from "zustand"
import { seedData } from "@/data/seed"
import type { AppSlice, AppState } from "../types"

export const createAppSlice: StateCreator<AppState, [], [], AppSlice> = (set, get) => ({
  hasHydrated: false,
  setHasHydrated: (v) => set({ hasHydrated: v }),

  resetDemoData: () => {
    set({
      company: seedData.company,
      numberingState: seedData.numberingState,
      customPrefixes: {},
      users: seedData.users,
      customers: seedData.customers,
      vendors: seedData.vendors,
      products: seedData.products,
      quotations: seedData.quotations,
      salesTargets: seedData.salesTargets,
      followUps: seedData.followUps,
      salesOrders: seedData.salesOrders,
      purchaseOrders: seedData.purchaseOrders,
      debitNotes: seedData.debitNotes,
      dispatches: seedData.dispatches,
      invoices: seedData.invoices,
      creditNotes: seedData.creditNotes,
      receipts: seedData.receipts,
      attendance: seedData.attendance,
      auditLog: seedData.auditLog,
    })
    get().recomputeAllInvoiceStatuses()
    get().logAudit("Settings", "update", "demo-data", undefined, "Demo data reset to original seed")
  },
})
