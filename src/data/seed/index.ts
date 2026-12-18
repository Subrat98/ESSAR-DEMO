import type {
  AttendanceRecord,
  AuditLogEntry,
  CompanySettings,
  CreditNote,
  Customer,
  DebitNote,
  Dispatch,
  FollowUp,
  Invoice,
  PurchaseOrder,
  Product,
  Quotation,
  Receipt,
  SalesOrder,
  SalesTarget,
  User,
  Vendor,
} from "@/types"
import type { NumberingState } from "@/lib/numbering"
import raw from "./seed-data.json"

export interface SeedData {
  generatedAt: string
  company: CompanySettings
  numberingState: NumberingState
  users: User[]
  products: Product[]
  vendors: Vendor[]
  customers: Customer[]
  quotations: Quotation[]
  salesTargets: SalesTarget[]
  followUps: FollowUp[]
  salesOrders: SalesOrder[]
  purchaseOrders: PurchaseOrder[]
  debitNotes: DebitNote[]
  dispatches: Dispatch[]
  invoices: Invoice[]
  creditNotes: CreditNote[]
  receipts: Receipt[]
  attendance: AttendanceRecord[]
  auditLog: AuditLogEntry[]
}

export const seedData = raw as unknown as SeedData
