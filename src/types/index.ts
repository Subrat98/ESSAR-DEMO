// ---------------------------------------------------------------------------
// ESSAR CORPORATION CRM — Domain types
// ---------------------------------------------------------------------------

export type Role =
  | "owner"
  | "sales_manager"
  | "sales_employee"
  | "accounts_employee"
  | "purchase_employee"

export interface User {
  id: string
  name: string
  email: string
  username: string
  password: string // demo only — plain text, never do this in a real system
  role: Role
  avatarColor: string
  active: boolean
  createdAt: string
}

export const INDIAN_STATES = [
  "Maharashtra",
  "Gujarat",
  "Karnataka",
  "Tamil Nadu",
  "Telangana",
  "Andhra Pradesh",
  "Rajasthan",
  "Delhi",
  "Uttar Pradesh",
  "West Bengal",
  "Madhya Pradesh",
  "Punjab",
  "Haryana",
] as const
export type IndianState = (typeof INDIAN_STATES)[number]

export interface Address {
  line1: string
  line2?: string
  city: string
  state: IndianState
  pincode: string
}

export interface ContactPerson {
  id: string
  name: string
  designation?: string
  phone: string
  email: string
}

export interface Customer {
  id: string
  name: string
  gstin: string
  pan: string
  billingAddress: Address
  shippingAddress: Address
  contacts: ContactPerson[]
  creditDays: number
  creditLimit: number
  assignedEmployeeId: string
  industry: string
  createdAt: string
}

export interface Vendor {
  id: string
  name: string
  gstin: string
  address: Address
  contactName: string
  contactPhone: string
  contactEmail: string
  paymentTermDays: number
  itemsSupplied: string[]
  createdAt: string
}

export type ProductCategory = "Mechanical Seal" | "Centrifugal Pump" | "Pump Spare"

export interface Product {
  id: string
  name: string
  category: ProductCategory
  hsnCode: string
  unit: string
  defaultRate: number
  gstPercent: number
  createdAt: string
}

// --- Line items shared shape -------------------------------------------------

export interface LineItem {
  id: string
  productId: string
  description: string
  hsnCode: string
  qty: number
  unit: string
  rate: number
  discountPercent: number
  gstPercent: number
}

export interface LineItemTotals {
  subtotal: number
  discountTotal: number
  taxableValue: number
  cgst: number
  sgst: number
  igst: number
  roundOff: number
  grandTotal: number
  taxType: "CGST_SGST" | "IGST"
}

// --- Sales: Quotations --------------------------------------------------------

export type QuotationStatus =
  | "draft"
  | "sent"
  | "negotiation"
  | "won"
  | "lost"
  | "expired"

export interface Quotation {
  id: string
  number: string
  customerId: string
  contactPersonId?: string
  date: string
  validTill: string
  items: LineItem[]
  terms: string
  ownerEmployeeId: string
  status: QuotationStatus
  convertedToSalesOrderId?: string
  duplicatedFromId?: string
  createdAt: string
  updatedAt: string
}

export interface SalesTarget {
  id: string
  employeeId: string
  year: number
  month: number // 1-12
  targetAmount: number
}

export type FollowUpType = "call" | "visit" | "email"

export interface FollowUp {
  id: string
  customerId: string
  employeeId: string
  type: FollowUpType
  notes: string
  date: string
  nextFollowUpDate?: string
  createdAt: string
}

// --- Sales Orders --------------------------------------------------------------

export type MaterialStatus =
  | "order_placed"
  | "under_process"
  | "material_ready"
  | "dispatched"

export interface MaterialStatusLogEntry {
  id: string
  status: MaterialStatus
  date: string
  userId: string
  remarks?: string
}

export interface UploadedFile {
  id: string
  name: string
  mimeType: string
  dataUrl: string
  uploadedAt: string
}

export interface SalesOrder {
  id: string
  number: string
  customerId: string
  quotationId?: string
  customerPoNumber: string
  customerPoDate: string
  customerPoValue: number
  expectedDeliveryDate: string
  customerPoFile?: UploadedFile
  items: LineItem[]
  materialStatus: MaterialStatus
  statusLog: MaterialStatusLogEntry[]
  ownerEmployeeId: string
  closed: boolean
  createdAt: string
  updatedAt: string
}

// --- Purchase ------------------------------------------------------------------

export type PurchaseOrderStatus =
  | "draft"
  | "sent"
  | "acknowledged"
  | "partially_received"
  | "received"
  | "closed"
  | "cancelled"

export interface PurchaseOrder {
  id: string
  number: string
  vendorId: string
  salesOrderId?: string
  orderDate: string
  expectedDeliveryDate: string
  items: LineItem[]
  status: PurchaseOrderStatus
  createdAt: string
  updatedAt: string
}

export interface DebitNote {
  id: string
  number: string
  vendorId: string
  purchaseOrderId: string
  date: string
  reason: "rate_difference" | "rejected_material" | "short_supply"
  amount: number
  remarks?: string
  createdAt: string
}

// --- Dispatch --------------------------------------------------------------------

export interface DispatchItem {
  productId: string
  description: string
  qty: number
  unit: string
}

export interface Dispatch {
  id: string
  number: string
  salesOrderId: string
  dispatchDate: string
  transporter: string
  lrNumber: string
  vehicleNumber: string
  items: DispatchItem[]
  partial: boolean
  createdAt: string
}

// --- Accounts: Invoices, Credit Notes, Receipts -----------------------------------

export type InvoiceType = "proforma" | "tax"
export type InvoiceStatus = "unpaid" | "partially_paid" | "paid" | "overdue"

export interface Invoice {
  id: string
  number: string
  type: InvoiceType
  salesOrderId: string
  customerId: string
  dispatchId?: string
  date: string
  dueDate: string
  items: LineItem[]
  totals: LineItemTotals
  status: InvoiceStatus
  createdAt: string
  updatedAt: string
}

export interface CreditNote {
  id: string
  number: string
  invoiceId: string
  customerId: string
  date: string
  reason: string
  amount: number
  createdAt: string
}

export type PaymentMode = "NEFT" | "RTGS" | "Cheque" | "UPI" | "Cash" | "Card"

export interface ReceiptAllocation {
  invoiceId: string
  amount: number
}

export interface Receipt {
  id: string
  number: string
  customerId: string
  date: string
  mode: PaymentMode
  referenceNo: string
  bank: string
  amount: number
  allocations: ReceiptAllocation[]
  createdAt: string
}

export type LedgerEntryType = "invoice" | "receipt" | "credit_note"

export interface LedgerEntry {
  id: string
  customerId: string
  date: string
  type: LedgerEntryType
  refId: string
  refNumber: string
  description: string
  debit: number
  credit: number
}

export interface AgeingBucket {
  label: "0-30" | "31-60" | "61-90" | "90+"
  amount: number
}

// --- Attendance ------------------------------------------------------------------

export type AttendanceStatus = "present" | "absent" | "half_day" | "leave" | "wfh"

export interface AttendanceRecord {
  id: string
  employeeId: string
  date: string // yyyy-MM-dd
  status: AttendanceStatus
  checkIn?: string
  checkOut?: string
}

// --- Audit -------------------------------------------------------------------------

export type AuditAction = "create" | "update" | "delete" | "status_change"

export interface AuditLogEntry {
  id: string
  userId: string
  module: string
  action: AuditAction
  recordId: string
  recordNumber?: string
  summary: string
  timestamp: string
}

// --- Settings ------------------------------------------------------------------------

export interface NumberingSeries {
  key:
    | "quotation"
    | "sales_order"
    | "purchase_order"
    | "proforma_invoice"
    | "tax_invoice"
    | "credit_note"
    | "debit_note"
    | "receipt"
    | "dispatch"
  prefix: string
  nextNumber: number
}

export interface CompanySettings {
  name: string
  tagline: string
  logoDataUrl?: string
  address: Address
  gstin: string
  pan: string
  bankName: string
  bankAccountNo: string
  bankIfsc: string
  bankBranch: string
  invoiceTerms: string
  state: IndianState // ESSAR's own state — decides CGST+SGST vs IGST
}

export type ThemeMode = "light" | "dark"
