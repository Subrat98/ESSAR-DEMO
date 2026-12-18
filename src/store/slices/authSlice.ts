import type { StateCreator } from "zustand"
import type { AppState, AuthSlice } from "../types"

export const createAuthSlice: StateCreator<AppState, [], [], AuthSlice> = (set, get) => ({
  currentUserId: null,
  login: (username, password) => {
    const user = get().users.find((u) => u.username === username.toLowerCase().trim() && u.active)
    if (!user || user.password !== password) return false
    set({ currentUserId: user.id })
    return true
  },
  loginAsDemo: (userId) => set({ currentUserId: userId }),
  logout: () => set({ currentUserId: null }),
})
