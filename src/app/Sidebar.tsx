import { ChevronsLeft, ChevronsRight, Droplets } from "lucide-react"
import { NavLink } from "react-router-dom"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { initials } from "@/lib/formatters"
import { canAccessModule, ROLE_LABELS } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { useAppStore } from "@/store"
import { NAV_SECTIONS } from "./navConfig"

export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))

  if (!currentUser) return null

  return (
    <aside
      className={cn(
        "no-print flex h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200",
        collapsed ? "w-[72px]" : "w-[260px]",
      )}
    >
      <div className={cn("flex h-16 items-center gap-2 border-b border-border px-4", collapsed && "justify-center px-0")}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-primary text-white">
          <Droplets className="h-4 w-4" />
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold text-text">ESSAR</p>
            <p className="truncate text-[10px] uppercase tracking-wide text-text-muted">Corporation</p>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV_SECTIONS.map((section) => {
          const items = section.items.filter((item) => canAccessModule(currentUser.role, item.module))
          if (items.length === 0) return null
          return (
            <div key={section.heading} className="mb-4">
              {!collapsed && (
                <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-text-muted">{section.heading}</p>
              )}
              <ul className="flex flex-col gap-0.5">
                {items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          "relative flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-surface-muted hover:text-text",
                          isActive && "bg-accent text-white hover:bg-accent hover:text-white",
                          collapsed && "justify-center px-0",
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" />}
                          {collapsed ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <item.icon className="h-5 w-5 shrink-0" />
                              </TooltipTrigger>
                              <TooltipContent side="right">{item.label}</TooltipContent>
                            </Tooltip>
                          ) : (
                            <item.icon className="h-5 w-5 shrink-0" />
                          )}
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>

      <div className={cn("flex items-center gap-2 border-t border-border p-3", collapsed && "justify-center")}>
        <Avatar className="h-8 w-8">
          <AvatarFallback style={{ backgroundColor: currentUser.avatarColor }}>{initials(currentUser.name)}</AvatarFallback>
        </Avatar>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-medium text-text">{currentUser.name}</p>
            <p className="truncate text-[11px] text-text-muted">{ROLE_LABELS[currentUser.role]}</p>
          </div>
        )}
        <button
          type="button"
          onClick={toggleSidebar}
          className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-text-muted hover:bg-surface-muted hover:text-text"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  )
}
