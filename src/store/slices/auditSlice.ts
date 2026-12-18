import { nanoid } from "nanoid"
import type { StateCreator } from "zustand"
import type { AppState, AuditSlice } from "../types"

export const createAuditSlice: StateCreator<AppState, [], [], AuditSlice> = (set, get) => ({
  auditLog: [],
  logAudit: (module, action, recordId, recordNumber, summary) => {
    const userId = get().currentUserId ?? "system"
    set((s) => ({
      auditLog: [
        {
          id: nanoid(8),
          userId,
          module,
          action,
          recordId,
          recordNumber,
          summary,
          timestamp: new Date().toISOString(),
        },
        ...s.auditLog,
      ],
    }))
  },
})
