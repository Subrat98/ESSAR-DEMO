import type { ReactNode } from "react"
import { Navigate } from "react-router-dom"
import { canAccessModule, type ModuleKey } from "@/lib/permissions"
import { useAppStore } from "@/store"

export function RequireAuth({ module, children }: { module?: ModuleKey; children: ReactNode }) {
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))

  if (!currentUser) return <Navigate to="/login" replace />
  if (module && !canAccessModule(currentUser.role, module)) return <Navigate to="/no-access" replace />
  return <>{children}</>
}
