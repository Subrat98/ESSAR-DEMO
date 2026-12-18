import type { StateCreator } from "zustand"
import type { AppState, UiSlice } from "../types"

export const createUiSlice: StateCreator<AppState, [], [], UiSlice> = (set) => ({
  theme: "light",
  sidebarCollapsed: false,
  toggleTheme: () => set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
  setTheme: (mode) => set({ theme: mode }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
})
