import type { Role } from "@/types"

export type ModuleKey =
  | "dashboard"
  | "sales"
  | "customers"
  | "sales-orders"
  | "purchase"
  | "dispatch"
  | "accounts"
  | "attendance"
  | "reports"
  | "settings"

export const ALL_MODULES: ModuleKey[] = [
  "dashboard",
  "sales",
  "customers",
  "sales-orders",
  "purchase",
  "dispatch",
  "accounts",
  "attendance",
  "reports",
  "settings",
]

export const ROLE_MODULES: Record<Role, ModuleKey[]> = {
  owner: ALL_MODULES,
  sales_manager: ["dashboard", "sales", "customers", "sales-orders", "dispatch", "attendance", "reports"],
  sales_employee: ["dashboard", "sales", "customers", "sales-orders", "attendance"],
  accounts_employee: ["dashboard", "accounts", "customers", "reports"],
  purchase_employee: ["dashboard", "purchase", "dispatch", "reports"],
}

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner / Admin",
  sales_manager: "Sales Manager",
  sales_employee: "Sales Employee",
  accounts_employee: "Accounts Employee",
  purchase_employee: "Purchase Employee",
}

export function canAccessModule(role: Role, moduleKey: ModuleKey): boolean {
  return ROLE_MODULES[role].includes(moduleKey)
}

/** Sales Employees only ever see records they own; every other role sees everything in-scope. */
export function isOwnScopeRole(role: Role): boolean {
  return role === "sales_employee"
}

export function canManageSettings(role: Role): boolean {
  return role === "owner"
}

export function canManageUsers(role: Role): boolean {
  return role === "owner"
}

export function canEditSalesTargets(role: Role): boolean {
  return role === "owner" || role === "sales_manager"
}

export function canRecordPayment(role: Role): boolean {
  return role === "owner" || role === "accounts_employee"
}

export function canEditPurchase(role: Role): boolean {
  return role === "owner" || role === "purchase_employee"
}

export function canMarkTeamAttendance(role: Role): boolean {
  return role === "owner" || role === "sales_manager"
}
