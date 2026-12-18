import {
  AlertTriangle,
  BarChart3,
  Boxes,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShieldCheck,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { ModuleKey } from "@/lib/permissions"

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  module: ModuleKey
}

export interface NavSection {
  heading: string
  items: NavItem[]
}

export const NAV_SECTIONS: NavSection[] = [
  { heading: "Overview", items: [{ label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, module: "dashboard" }] },
  {
    heading: "Sales",
    items: [
      { label: "Quotations", to: "/sales/quotations", icon: FileText, module: "sales" },
      { label: "Sales Targets", to: "/sales/targets", icon: BarChart3, module: "sales" },
      { label: "Follow-ups", to: "/sales/followups", icon: UserCheck, module: "sales" },
      { label: "Customers", to: "/customers", icon: Users, module: "customers" },
    ],
  },
  {
    heading: "Orders",
    items: [
      { label: "Sales Orders", to: "/sales-orders", icon: ClipboardList, module: "sales-orders" },
      { label: "Dispatch", to: "/dispatch", icon: Truck, module: "dispatch" },
    ],
  },
  {
    heading: "Purchase",
    items: [
      { label: "Vendors", to: "/purchase/vendors", icon: Boxes, module: "purchase" },
      { label: "Purchase Orders", to: "/purchase/orders", icon: Package, module: "purchase" },
      { label: "Debit Notes", to: "/purchase/debit-notes", icon: FileSpreadsheet, module: "purchase" },
    ],
  },
  {
    heading: "Accounts",
    items: [
      { label: "Invoices", to: "/accounts/invoices", icon: Receipt, module: "accounts" },
      { label: "Credit Notes", to: "/accounts/credit-notes", icon: FileSpreadsheet, module: "accounts" },
      { label: "Receipts", to: "/accounts/receipts", icon: Wallet, module: "accounts" },
      { label: "Pending Payments", to: "/accounts/pending-payments", icon: AlertTriangle, module: "accounts" },
      { label: "Customer Ledger", to: "/accounts/ledger", icon: CreditCard, module: "accounts" },
      { label: "GST Reports", to: "/accounts/gst", icon: FileText, module: "accounts" },
      { label: "Bank Reconciliation", to: "/accounts/bank-reconciliation", icon: Wallet, module: "accounts" },
    ],
  },
  { heading: "People", items: [{ label: "Attendance", to: "/attendance", icon: UserCheck, module: "attendance" }] },
  { heading: "Reports", items: [{ label: "Reports Centre", to: "/reports", icon: BarChart3, module: "reports" }] },
  {
    heading: "Settings",
    items: [
      { label: "Company & Numbering", to: "/settings", icon: Settings, module: "settings" },
      { label: "Users", to: "/settings/users", icon: Users, module: "settings" },
      { label: "Products", to: "/settings/products", icon: Package, module: "settings" },
      { label: "Audit Trail", to: "/settings/audit-log", icon: ShieldCheck, module: "settings" },
    ],
  },
]
