import {
  Bell,
  ChevronDown,
  Droplets,
  FileText,
  LogOut,
  Menu,
  Moon,
  Plus,
  Receipt,
  Search,
  Settings,
  Sun,
  UserCog,
  Wallet,
} from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { initials } from "@/lib/formatters"
import { ROLE_LABELS } from "@/lib/permissions"
import { useAppStore } from "@/store"
import { useAlerts } from "@/features/dashboard/useAlerts"
import { GlobalSearch } from "./GlobalSearch"

export function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const navigate = useNavigate()
  const theme = useAppStore((s) => s.theme)
  const toggleTheme = useAppStore((s) => s.toggleTheme)
  const logout = useAppStore((s) => s.logout)
  const loginAsDemo = useAppStore((s) => s.loginAsDemo)
  const users = useAppStore((s) => s.users)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const alerts = useAlerts()
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearchOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  if (!currentUser) return null

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-2 bg-accent px-3 text-white shadow-[0_1px_0_rgba(0,0,0,0.08)] sm:gap-3 sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-white hover:bg-white/10 lg:hidden"
        title="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex shrink-0 items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-primary text-white">
          <Droplets className="h-4.5 w-4.5" />
        </div>
        <div className="hidden leading-tight xl:block">
          <p className="text-sm font-bold tracking-wide">ESSAR</p>
          <p className="truncate text-[11px] text-white/55">CORPORATION · Mechanical Seals &amp; Pumps</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="ml-2 hidden h-9 min-w-[140px] max-w-[200px] flex-1 items-center gap-2 overflow-hidden rounded-full border border-white/15 bg-white/10 px-3 text-sm text-white/70 transition-colors hover:border-white/30 hover:bg-white/15 sm:ml-4 sm:flex lg:max-w-sm"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="flex-1 truncate whitespace-nowrap text-left">Search SO, invoice, customer…</span>
        <kbd className="hidden shrink-0 rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] text-white/70 lg:inline-block">⌘K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 sm:hidden"
        title="Search"
      >
        <Search className="h-4 w-4" />
      </button>
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="px-2.5 sm:px-4">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Create</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => navigate("/sales/quotations?new=1")}>
              <FileText className="h-4 w-4" /> New Quotation
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/customers?new=1")}>
              <UserCog className="h-4 w-4" /> New Customer
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/sales-orders")}>
              <Receipt className="h-4 w-4" /> New Invoice (from Sales Order)
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/accounts/receipts?new=1")}>
              <Wallet className="h-4 w-4" /> Record Payment
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/purchase/orders?new=1")}>
              <FileText className="h-4 w-4" /> New Vendor PO
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative text-white hover:bg-white/10">
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
                  {alerts.length}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0">
            <div className="border-b border-border px-4 py-3 text-sm font-semibold text-text">Alerts</div>
            <div className="max-h-80 overflow-y-auto">
              {alerts.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-text-muted">All caught up — no alerts.</p>
              ) : (
                alerts.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => navigate(a.href)}
                    className="flex w-full flex-col items-start gap-0.5 border-b border-border px-4 py-2.5 text-left last:border-b-0 hover:bg-surface-muted"
                  >
                    <span className="text-sm font-medium text-text">{a.title}</span>
                    <span className="text-xs text-text-muted">{a.subtitle}</span>
                  </button>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>

        <Button variant="ghost" size="icon" className="text-white hover:bg-white/10" onClick={toggleTheme} title="Toggle dark mode">
          {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="gap-1.5 border-white/25 bg-white/5 text-white hover:bg-white/15 md:h-10 md:w-auto md:px-3">
              <UserCog className="h-4 w-4 md:hidden" />
              <Badge variant="accent" className="hidden bg-white/15 text-white md:inline-flex">
                {ROLE_LABELS[currentUser.role]}
              </Badge>
              <ChevronDown className="hidden h-3.5 w-3.5 md:block" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>Switch demo role</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {users.map((u) => (
              <DropdownMenuItem key={u.id} onSelect={() => loginAsDemo(u.id)} className="justify-between">
                <span>{u.name}</span>
                <span className="text-xs text-text-muted">{ROLE_LABELS[u.role]}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarFallback style={{ backgroundColor: currentUser.avatarColor }}>{initials(currentUser.name)}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{currentUser.name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/settings")}>
              <Settings className="h-4 w-4" /> Settings
            </DropdownMenuItem>
            <DropdownMenuItem destructive onSelect={() => logout()}>
              <LogOut className="h-4 w-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
