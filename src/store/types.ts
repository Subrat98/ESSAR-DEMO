import type {
  AttendanceRecord,
  AttendanceStatus,
  AuditLogEntry,
  CompanySettings,
  CreditNote,
  Customer,
  DebitNote,
  Dispatch,
  FollowUp,
  Invoice,
  InvoiceType,
  LineItem,
  MaterialStatus,
  NumberingSeries,
  PaymentMode,
  Product,
  PurchaseOrder,
  PurchaseOrderStatus,
  Quotation,
  QuotationStatus,
  Receipt,
  ReceiptAllocation,
  Role,
  SalesOrder,
  SalesTarget,
  ThemeMode,
  User,
  Vendor,
} from "@/types"
import type { NumberingState } from "@/lib/numbering"

export interface AuthSlice {
  currentUserId: string | null
  login: (username: string, password: string) => boolean
  loginAsDemo: (userId: string) => void
  logout: () => void
}

export interface UiSlice {
  theme: ThemeMode
  sidebarCollapsed: boolean
  toggleTheme: () => void
  setTheme: (mode: ThemeMode) => void
  toggleSidebar: () => void
}

export interface AuditSlice {
  auditLog: AuditLogEntry[]
  logAudit: (
    module: string,
    action: AuditLogEntry["action"],
    recordId: string,
    recordNumber: string | undefined,
    summary: string,
  ) => void
}

export interface MastersSlice {
  company: CompanySettings
  numberingState: NumberingState
  customPrefixes: Partial<Record<NumberingSeries["key"], string>>
  users: User[]
  customers: Customer[]
  vendors: Vendor[]
  products: Product[]
  generateNumber: (key: NumberingSeries["key"], date?: Date) => string
  updateCompanySettings: (patch: Partial<CompanySettings>) => void
  updateNumberingPrefix: (key: NumberingSeries["key"], prefix: string) => void
  addCustomer: (data: Omit<Customer, "id" | "createdAt">) => Customer
  updateCustomer: (id: string, patch: Partial<Customer>) => void
  addVendor: (data: Omit<Vendor, "id" | "createdAt">) => Vendor
  updateVendor: (id: string, patch: Partial<Vendor>) => void
  addProduct: (data: Omit<Product, "id" | "createdAt">) => Product
  updateProduct: (id: string, patch: Partial<Product>) => void
  addUser: (data: Omit<User, "id" | "createdAt">) => User
  updateUser: (id: string, patch: Partial<User>) => void
}

export interface SalesSlice {
  quotations: Quotation[]
  salesTargets: SalesTarget[]
  followUps: FollowUp[]
  createQuotation: (data: {
    customerId: string
    contactPersonId?: string
    date: string
    validTill: string
    items: LineItem[]
    terms: string
    ownerEmployeeId: string
  }) => Quotation
  updateQuotation: (id: string, patch: Partial<Quotation>) => void
  setQuotationStatus: (id: string, status: QuotationStatus) => void
  duplicateQuotation: (id: string) => Quotation
  convertQuotationToSalesOrder: (
    quotationId: string,
    details: { customerPoNumber: string; customerPoDate: string; expectedDeliveryDate: string; customerPoFile?: SalesOrder["customerPoFile"] },
  ) => SalesOrder
  upsertSalesTarget: (employeeId: string, year: number, month: number, targetAmount: number) => void
  addFollowUp: (data: Omit<FollowUp, "id" | "createdAt">) => FollowUp
}

export interface SalesOrdersSlice {
  salesOrders: SalesOrder[]
  createSalesOrder: (data: {
    customerId: string
    quotationId?: string
    customerPoNumber: string
    customerPoDate: string
    expectedDeliveryDate: string
    items: LineItem[]
    ownerEmployeeId: string
    customerPoFile?: SalesOrder["customerPoFile"]
  }) => SalesOrder
  updateMaterialStatus: (soId: string, status: MaterialStatus, userId: string, remarks?: string) => void
  attachCustomerPoFile: (soId: string, file: SalesOrder["customerPoFile"]) => void
  closeSalesOrder: (soId: string) => void
}

export interface PurchaseSlice {
  purchaseOrders: PurchaseOrder[]
  debitNotes: DebitNote[]
  createPurchaseOrder: (data: {
    vendorId: string
    salesOrderId?: string
    orderDate: string
    expectedDeliveryDate: string
    items: LineItem[]
  }) => PurchaseOrder
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus) => void
  createDebitNote: (data: Omit<DebitNote, "id" | "number" | "createdAt">) => DebitNote
}

export interface DispatchSlice {
  dispatches: Dispatch[]
  createDispatch: (data: {
    salesOrderId: string
    dispatchDate: string
    transporter: string
    lrNumber: string
    vehicleNumber: string
    items: Dispatch["items"]
    partial: boolean
  }) => Dispatch
}

export interface AccountsSlice {
  invoices: Invoice[]
  creditNotes: CreditNote[]
  receipts: Receipt[]
  createInvoice: (data: { salesOrderId: string; type: InvoiceType; dispatchId?: string; date: string }) => Invoice
  createCreditNote: (data: { invoiceId: string; date: string; reason: string; amount: number }) => CreditNote
  recordReceipt: (data: {
    customerId: string
    date: string
    mode: PaymentMode
    referenceNo: string
    bank: string
    allocations: ReceiptAllocation[]
  }) => Receipt
  _recomputeInvoiceStatus: (invoiceId: string) => void
  recomputeAllInvoiceStatuses: () => void
}

export interface AttendanceSlice {
  attendance: AttendanceRecord[]
  markAttendance: (employeeId: string, date: string, status: AttendanceStatus, checkIn?: string, checkOut?: string) => void
}

export interface AppSlice {
  resetDemoData: () => void
  hasHydrated: boolean
  setHasHydrated: (v: boolean) => void
}

export type AppState = AuthSlice &
  UiSlice &
  AuditSlice &
  MastersSlice &
  SalesSlice &
  SalesOrdersSlice &
  PurchaseSlice &
  DispatchSlice &
  AccountsSlice &
  AttendanceSlice &
  AppSlice

export type { Role }
