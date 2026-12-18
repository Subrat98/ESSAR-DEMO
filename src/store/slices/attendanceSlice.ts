import { nanoid } from "nanoid"
import type { StateCreator } from "zustand"
import type { AppState, AttendanceSlice } from "../types"

export const createAttendanceSlice: StateCreator<AppState, [], [], AttendanceSlice> = (set, get) => ({
  attendance: [],

  markAttendance: (employeeId, date, status, checkIn, checkOut) => {
    set((s) => {
      const existing = s.attendance.find((a) => a.employeeId === employeeId && a.date === date)
      if (existing) {
        return { attendance: s.attendance.map((a) => (a.id === existing.id ? { ...a, status, checkIn, checkOut } : a)) }
      }
      return { attendance: [...s.attendance, { id: nanoid(8), employeeId, date, status, checkIn, checkOut }] }
    })
    const user = get().users.find((u) => u.id === employeeId)
    get().logAudit("Attendance", "update", employeeId, user?.name, `Attendance for ${date} marked "${status.replace("_", " ")}"`)
  },
})
