import { create } from "zustand"
import { persist } from "zustand/middleware"
import { seedData } from "@/data/seed"
import { createAccountsSlice } from "./slices/accountsSlice"
import { createAppSlice } from "./slices/appSlice"
import { createAttendanceSlice } from "./slices/attendanceSlice"
import { createAuditSlice } from "./slices/auditSlice"
import { createAuthSlice } from "./slices/authSlice"
import { createDispatchSlice } from "./slices/dispatchSlice"
import { createMastersSlice } from "./slices/mastersSlice"
import { createPurchaseSlice } from "./slices/purchaseSlice"
import { createSalesSlice } from "./slices/salesSlice"
import { createSalesOrdersSlice } from "./slices/salesOrdersSlice"
import { createUiSlice } from "./slices/uiSlice"
import type { AppState } from "./types"

export const STORAGE_KEY = "essar-crm-store"

export const useAppStore = create<AppState>()(
  persist(
    (...a) => ({
      ...createAuthSlice(...a),
      ...createUiSlice(...a),
      ...createAuditSlice(...a),
      ...createMastersSlice(...a),
      ...createSalesSlice(...a),
      ...createSalesOrdersSlice(...a),
      ...createPurchaseSlice(...a),
      ...createDispatchSlice(...a),
      ...createAccountsSlice(...a),
      ...createAttendanceSlice(...a),
      ...createAppSlice(...a),

      // Seed-derived initial state, overridden above by whichever slice owns each key.
      company: seedData.company,
      numberingState: seedData.numberingState,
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
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
        state?.recomputeAllInvoiceStatuses()
      },
    },
  ),
)
