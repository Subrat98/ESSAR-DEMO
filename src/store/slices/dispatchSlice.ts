import { nanoid } from "nanoid"
import type { StateCreator } from "zustand"
import type { AppState, DispatchSlice } from "../types"

export const createDispatchSlice: StateCreator<AppState, [], [], DispatchSlice> = (set, get) => ({
  dispatches: [],

  createDispatch: (data) => {
    const dispatch = {
      id: nanoid(8),
      number: get().generateNumber("dispatch", new Date(data.dispatchDate)),
      ...data,
      createdAt: new Date().toISOString(),
    }
    set((s) => ({ dispatches: [dispatch, ...s.dispatches] }))
    const so = get().salesOrders.find((x) => x.id === data.salesOrderId)
    get().logAudit(
      "Dispatch",
      "create",
      dispatch.id,
      dispatch.number,
      `${data.partial ? "Partial dispatch" : "Dispatch"} recorded for ${so?.number ?? "Sales Order"}`,
    )
    if (!data.partial) {
      const userId = get().currentUserId ?? so?.ownerEmployeeId ?? "system"
      get().updateMaterialStatus(data.salesOrderId, "dispatched", userId, `Dispatched via ${dispatch.number} (${data.transporter}, ${data.vehicleNumber}).`)
    }
    return dispatch
  },
})
