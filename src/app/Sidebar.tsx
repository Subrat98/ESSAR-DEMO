import { AnimatePresence, motion } from "framer-motion"
import { ChevronsLeft, ChevronsRight, Droplets, X } from "lucide-react"
import { NavLink } from "react-router-dom"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { initials } from "@/lib/formatters"
import { canAccessModule, ROLE_LABELS } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { useAppStore } from "@/store"
import { NAV_SECTIONS } from "./navConfig"

function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  if (!currentUser) return null

  return (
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
                    onClick={onNavigate}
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
  )
}

function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  if (!currentUser) return null
  return (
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
    </div>
  )
}

/** Desktop rail: inline flex child, collapsible to a 72px icon rail. Hidden below `lg`. */
export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)

  return (
    <aside
      className={cn(
        "no-print hidden h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 lg:flex",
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

      <NavList collapsed={collapsed} />
      <SidebarFooter collapsed={collapsed} />

      <div className={cn("flex items-center border-t border-border p-2", collapsed ? "justify-center" : "justify-end")}>
        <button
          type="button"
          onClick={toggleSidebar}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-text-muted hover:bg-surface-muted hover:text-text"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  )
}

/** Mobile/tablet off-canvas drawer: shown below `lg`, triggered by the TopBar's hamburger button. */
export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="no-print fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
          />
          <motion.aside
            className="no-print fixed inset-y-0 left-0 z-50 flex h-screen w-[280px] max-w-[85vw] flex-col border-r border-border bg-surface shadow-[var(--shadow-popover)] lg:hidden"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className="flex h-16 items-center gap-2 border-b border-border px-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-primary text-white">
                <Droplets className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold text-text">ESSAR</p>
                <p className="truncate text-[10px] uppercase tracking-wide text-text-muted">Corporation</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-text-muted hover:bg-surface-muted hover:text-text"
                title="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <NavList collapsed={false} onNavigate={onClose} />
            <SidebarFooter collapsed={false} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
