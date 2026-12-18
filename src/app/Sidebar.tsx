import { AnimatePresence, motion } from "framer-motion"
import { ChevronsLeft, ChevronsRight, Droplets, X } from "lucide-react"
import { NavLink } from "react-router-dom"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { canAccessModule } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { useAppStore } from "@/store"
import { NAV_SECTIONS } from "./navConfig"

const SECTION_DOT_CLASSES: Record<string, string> = {
  Overview: "bg-accent",
  Sales: "bg-primary",
  Orders: "bg-info",
  Purchase: "bg-warning",
  Accounts: "bg-success",
  People: "bg-accent",
  Reports: "bg-primary",
  Settings: "bg-info",
}

const SECTION_GROUP_CLASSES: Record<string, string> = {
  Overview: "border-accent/15 bg-accent/[0.04]",
  Sales: "border-primary/15 bg-primary-soft/25",
  Orders: "border-info/15 bg-info-soft/25",
  Purchase: "border-warning/15 bg-warning-soft/25",
  Accounts: "border-success/15 bg-success-soft/25",
  People: "border-accent/15 bg-accent/[0.04]",
  Reports: "border-primary/15 bg-primary-soft/25",
  Settings: "border-info/15 bg-info-soft/25",
}

const SECTION_ICON_CLASSES: Record<string, string> = {
  Overview: "bg-accent/15 text-accent",
  Sales: "bg-primary-soft text-primary",
  Orders: "bg-info-soft text-info",
  Purchase: "bg-warning-soft text-warning",
  Accounts: "bg-success-soft text-success",
  People: "bg-accent/15 text-accent",
  Reports: "bg-primary-soft text-primary",
  Settings: "bg-info-soft text-info",
}

function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  if (!currentUser) return null

  return (
    <nav className="flex-1 overflow-y-auto px-2 py-3">
      {NAV_SECTIONS.map((section) => {
        const items = section.items.filter((item) => canAccessModule(currentUser.role, item.module))
        if (items.length === 0) return null
        const groupClasses = SECTION_GROUP_CLASSES[section.heading] ?? "border-accent/15 bg-accent/[0.04]"
        const iconClasses = SECTION_ICON_CLASSES[section.heading] ?? "bg-accent/15 text-accent"
        return (
          <div key={section.heading} className={cn("mb-3 rounded-[10px] border p-2", groupClasses, collapsed && "border-transparent bg-transparent p-0")}>
            {!collapsed && (
              <p className="flex items-center gap-1.5 px-1.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-text-muted">
                <span className={cn("h-[5px] w-[5px] shrink-0 rounded-full", SECTION_DOT_CLASSES[section.heading] ?? "bg-accent")} />
                {section.heading}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "relative flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-primary-soft/60 hover:text-primary",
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
                              <span
                                className={cn(
                                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]",
                                  isActive ? "bg-white/15 text-white" : iconClasses,
                                )}
                              >
                                <item.icon className="h-4 w-4" />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="right">{item.label}</TooltipContent>
                          </Tooltip>
                        ) : (
                          <>
                            <item.icon className="h-[17px] w-[17px] shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </>
                        )}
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

/** Desktop rail: inline flex child, collapsible to a 72px icon rail. Hidden below `lg`. */
export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)

  return (
    <aside
      className={cn(
        "no-print hidden h-screen shrink-0 flex-col border-r border-border bg-gradient-to-b from-surface via-surface to-primary-soft/15 transition-[width] duration-200 lg:flex",
        collapsed ? "w-[72px]" : "w-[260px]",
      )}
    >
      <div className={cn("flex h-[72px] items-center gap-3 border-b border-border px-4", collapsed && "justify-center px-0")}>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-primary to-[#b91c1c] text-white shadow-[0_3px_10px_-2px_rgba(220,38,38,0.45)]">
          <Droplets className="h-5 w-5" />
        </div>
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-bold tracking-tight text-text">
              ESSAR <span className="text-primary">CORPORATION</span>
            </p>
            <p className="truncate text-[10px] font-semibold text-accent">Efficiency in Fluid Transmission</p>
          </div>
        )}
      </div>

      <NavList collapsed={collapsed} />

      <div className={cn("flex items-center border-t border-border bg-primary-soft/20 p-2", collapsed ? "justify-center" : "justify-end")}>
        <button
          type="button"
          onClick={toggleSidebar}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-text-muted hover:bg-primary-soft hover:text-primary"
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
            className="no-print fixed inset-y-0 left-0 z-50 flex h-screen w-[280px] max-w-[85vw] flex-col border-r border-border bg-gradient-to-b from-surface via-surface to-primary-soft/15 shadow-[var(--shadow-popover)] lg:hidden"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div className="flex h-[72px] items-center gap-3 border-b border-border px-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-primary to-[#b91c1c] text-white shadow-[0_3px_10px_-2px_rgba(220,38,38,0.45)]">
                <Droplets className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[13px] font-bold tracking-tight text-text">
                  ESSAR <span className="text-primary">CORPORATION</span>
                </p>
                <p className="truncate text-[9.5px] font-semibold text-accent">Efficiency in Fluid Transmission</p>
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
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
