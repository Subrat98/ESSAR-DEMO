// ---------------------------------------------------------------------------
// Deterministic seed-data generator for the ESSAR CORPORATION CRM POC.
//
// Run with `npm run seed`. Produces `src/data/seed/seed-data.json`, a static
// snapshot consumed by the Zustand store's initial state. Re-running this
// script with the same seed always produces the same output, and every
// derived number (GST, outstanding, ledger) is computed with the same pure
// functions the running app uses, so seed data is consistent by construction.
// ---------------------------------------------------------------------------

import { writeFileSync, mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { computeTotals } from "../../lib/gst"
import { invoiceOutstanding } from "../../lib/ledger"
import { nextDocNumber, type NumberingState } from "../../lib/numbering"
import type {
  Address,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogEntry,
  CompanySettings,
  CreditNote,
  Customer,
  DebitNote,
  Dispatch,
  FollowUp,
  IndianState,
  Invoice,
  LineItem,
  MaterialStatus,
  MaterialStatusLogEntry,
  PaymentMode,
  Product,
  ProductCategory,
  PurchaseOrder,
  PurchaseOrderStatus,
  Quotation,
  QuotationStatus,
  Receipt,
  ReceiptAllocation,
  Role,
  SalesOrder,
  SalesTarget,
  User,
  Vendor,
} from "../../types"

const __dirname = dirname(fileURLToPath(import.meta.url))
const TODAY = new Date("2026-12-18T00:00:00")

// --- Deterministic PRNG (mulberry32) ----------------------------------------

function mulberry32(seed: number) {
  let a = seed
  return function random() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rng = mulberry32(20261218)

function randInt(min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min
}
function randFloat(min: number, max: number): number {
  return rng() * (max - min) + min
}
function pick<T>(arr: readonly T[]): T {
  return arr[randInt(0, arr.length - 1)]
}
function pickWeighted<T>(options: [T, number][]): T {
  const total = options.reduce((s, [, w]) => s + w, 0)
  let r = rng() * total
  for (const [value, weight] of options) {
    r -= weight
    if (r <= 0) return value
  }
  return options[options.length - 1][0]
}
function chance(p: number): boolean {
  return rng() < p
}
function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}
function addMonths(date: Date, months: number): Date {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d
}
function clampToToday(date: Date): Date {
  return date > TODAY ? new Date(TODAY) : date
}
function iso(date: Date): string {
  // Build the LOCAL calendar date, not toISOString()'s UTC conversion — every date here is
  // constructed as a local-midnight Date (via addDays/addMonths/setDate), and in a positive
  // UTC-offset timezone like IST, toISOString() shifts it back a full calendar day (local
  // midnight Dec 18 IST becomes "2026-12-17T18:30:00.000Z"). That silently dated everything
  // in the dataset one day earlier than intended, including "today" itself.
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}
function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

let idCounters: Record<string, number> = {}
function id(prefix: string): string {
  idCounters[prefix] = (idCounters[prefix] ?? 0) + 1
  return `${prefix}-${idCounters[prefix]}`
}

let numberingState: NumberingState = {}
function genNumber(key: Parameters<typeof nextDocNumber>[1], date: Date): string {
  const { number, nextState } = nextDocNumber(numberingState, key, date, "ESC")
  numberingState = nextState
  return number
}

// --- Reference data ---------------------------------------------------------

const STATE_CODES: Record<IndianState, string> = {
  Maharashtra: "27",
  Gujarat: "24",
  Karnataka: "29",
  "Tamil Nadu": "33",
  Telangana: "36",
  "Andhra Pradesh": "37",
  Rajasthan: "08",
  Delhi: "07",
  "Uttar Pradesh": "09",
  "West Bengal": "19",
  "Madhya Pradesh": "23",
  Punjab: "03",
  Haryana: "06",
}

const PAN_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
function randomPan(): string {
  let s = ""
  for (let i = 0; i < 5; i++) s += PAN_LETTERS[randInt(0, 25)]
  for (let i = 0; i < 4; i++) s += randInt(0, 9)
  s += PAN_LETTERS[randInt(0, 25)]
  return s
}
function gstinFor(state: IndianState): string {
  const pan = randomPan()
  return `${STATE_CODES[state]}${pan}1Z${randInt(1, 9)}`
}

const COMPANY: CompanySettings = {
  name: "ESSAR CORPORATION",
  tagline: "Efficiency in Fluid Transmission",
  address: {
    line1: "Plot No. 42, MIDC Industrial Area",
    line2: "Phase II, Ambernath",
    city: "Thane",
    state: "Maharashtra",
    pincode: "421506",
  },
  gstin: "27AASCE1234F1Z5",
  pan: "AASCE1234F",
  bankName: "HDFC Bank",
  bankAccountNo: "50200012345678",
  bankIfsc: "HDFC0000123",
  bankBranch: "Ambernath MIDC Branch",
  invoiceTerms:
    "Payment due within agreed credit days from invoice date. Interest @18% p.a. charged on overdue amounts. Goods once sold will not be taken back. Subject to Thane jurisdiction only.",
  state: "Maharashtra",
}

// --- Users -------------------------------------------------------------------

interface SeedUserDef {
  name: string
  username: string
  role: Role
  avatarColor: string
}
const USER_DEFS: SeedUserDef[] = [
  { name: "Rajesh Deshmukh", username: "rajesh", role: "owner", avatarColor: "#0B3D91" },
  { name: "Vikram Oak", username: "vikram", role: "sales_manager", avatarColor: "#0EA5A4" },
  { name: "Anita Kulkarni", username: "anita", role: "sales_employee", avatarColor: "#8B5CF6" },
  { name: "Suresh Patil", username: "suresh", role: "sales_employee", avatarColor: "#F59E0B" },
  { name: "Priya Sharma", username: "priya", role: "sales_employee", avatarColor: "#EF4444" },
  { name: "Rohan Joshi", username: "rohan", role: "sales_employee", avatarColor: "#2563EB" },
  { name: "Meena Iyer", username: "meena", role: "accounts_employee", avatarColor: "#16A34A" },
  { name: "Nitin Gokhale", username: "nitin", role: "accounts_employee", avatarColor: "#D97706" },
  { name: "Sanjay Rane", username: "sanjay", role: "purchase_employee", avatarColor: "#0B3D91" },
  { name: "Kavita Naik", username: "kavita", role: "purchase_employee", avatarColor: "#0EA5A4" },
]
const DEMO_PASSWORD = "essar@123"

const users: User[] = USER_DEFS.map((def) => ({
  id: id("usr"),
  name: def.name,
  email: `${def.username}@essarcorp.in`,
  username: def.username,
  password: DEMO_PASSWORD,
  role: def.role,
  avatarColor: def.avatarColor,
  active: true,
  createdAt: iso(addMonths(TODAY, -18)),
}))
const salesEmployees = users.filter((u) => u.role === "sales_employee")
const salesPeople = users.filter((u) => u.role === "sales_employee" || u.role === "sales_manager")
const owner = users.find((u) => u.role === "owner")!

// --- Products ------------------------------------------------------------------

interface ProductDef {
  name: string
  category: ProductCategory
  hsnCode: string
  unit: string
  rate: number
}
const PRODUCT_DEFS: ProductDef[] = [
  { name: "Single Spring Mechanical Seal 25mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 1800 },
  { name: "Single Spring Mechanical Seal 35mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 2200 },
  { name: "Single Spring Mechanical Seal 50mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 2800 },
  { name: "Cartridge Mechanical Seal – Dual 40mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 6500 },
  { name: "Cartridge Mechanical Seal – Dual 60mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 8900 },
  { name: "Bellows Mechanical Seal 30mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 3400 },
  { name: "Metal Bellow Seal – High Temp 45mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 7200 },
  { name: "Mechanical Seal Repair Kit", category: "Mechanical Seal", hsnCode: "8484", unit: "Set", rate: 1200 },
  { name: "Seal Face – Silicon Carbide 35mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 1500 },
  { name: "Seal Face – Tungsten Carbide 35mm", category: "Mechanical Seal", hsnCode: "8484", unit: "Nos", rate: 1750 },
  { name: "Centrifugal Pump 3HP Monoblock", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 14500 },
  { name: "Centrifugal Pump 5HP Monoblock", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 21500 },
  { name: "Centrifugal Pump 7.5HP Monoblock", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 32000 },
  { name: "End Suction Pump 10HP", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 48000 },
  { name: "End Suction Pump 15HP", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 68000 },
  { name: "Horizontal Split Case Pump 20HP", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 125000 },
  { name: "Vertical Inline Pump 5HP", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 26500 },
  { name: "Self Priming Pump 3HP", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 17800 },
  { name: "Multistage Centrifugal Pump 10HP", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 76000 },
  { name: "Submersible Pump 5HP", category: "Centrifugal Pump", hsnCode: "8413", unit: "Nos", rate: 24000 },
  { name: "Impeller – SS316", category: "Pump Spare", hsnCode: "8487", unit: "Nos", rate: 3200 },
  { name: "Impeller – Cast Iron", category: "Pump Spare", hsnCode: "8487", unit: "Nos", rate: 1800 },
  { name: "Pump Shaft Sleeve", category: "Pump Spare", hsnCode: "8487", unit: "Nos", rate: 950 },
  { name: "Gland Packing Set", category: "Pump Spare", hsnCode: "8487", unit: "Set", rate: 650 },
  { name: "Bearing Housing", category: "Pump Spare", hsnCode: "8487", unit: "Nos", rate: 2100 },
  { name: "Volute Casing", category: "Pump Spare", hsnCode: "8487", unit: "Nos", rate: 5400 },
  { name: "Wear Ring Set", category: "Pump Spare", hsnCode: "8487", unit: "Set", rate: 850 },
]
const products: Product[] = PRODUCT_DEFS.map((p) => ({
  id: id("prod"),
  name: p.name,
  category: p.category,
  hsnCode: p.hsnCode,
  unit: p.unit,
  defaultRate: p.rate,
  gstPercent: 18,
  createdAt: iso(addMonths(TODAY, -18)),
}))

// --- Vendors -------------------------------------------------------------------

interface VendorDef {
  name: string
  city: string
  state: IndianState
  supplies: string[]
}
const VENDOR_DEFS: VendorDef[] = [
  { name: "Shree Precision Castings Pvt Ltd", city: "Kolhapur", state: "Maharashtra", supplies: ["Castings"] },
  { name: "Bharat CNC Machining Works", city: "Pune", state: "Maharashtra", supplies: ["Machining"] },
  { name: "Supreme Seal Faces India", city: "Vadodara", state: "Gujarat", supplies: ["Seal Faces"] },
  { name: "National Bearing Traders", city: "Mumbai", state: "Maharashtra", supplies: ["Bearings"] },
  { name: "Kirti Electric Motors Ltd", city: "Ahmedabad", state: "Gujarat", supplies: ["Motors"] },
  { name: "Deccan Foundry & Castings", city: "Belgaum", state: "Karnataka", supplies: ["Castings"] },
  { name: "Precision Tool & Die Co", city: "Pune", state: "Maharashtra", supplies: ["Machining"] },
  { name: "Universal Carbide Seals", city: "Chennai", state: "Tamil Nadu", supplies: ["Seal Faces"] },
  { name: "SKF Authorised Bearing Distributor", city: "Bengaluru", state: "Karnataka", supplies: ["Bearings"] },
  { name: "Crompton Motor Agencies", city: "Hyderabad", state: "Telangana", supplies: ["Motors"] },
]
const vendors: Vendor[] = VENDOR_DEFS.map((v, i) => ({
  id: id("ven"),
  name: v.name,
  gstin: gstinFor(v.state),
  address: { line1: `${20 + i * 3}, Industrial Estate`, city: v.city, state: v.state, pincode: `${400000 + i * 137}` },
  contactName: pick(["Mahesh Kadam", "Ramesh Shah", "Suresh Iyer", "Vijay Nair", "Arun Desai"]),
  contactPhone: `98${randInt(10000000, 99999999)}`,
  contactEmail: `sales@${v.name.toLowerCase().replace(/[^a-z]+/g, "")}.in`,
  paymentTermDays: pick([15, 30, 45, 60]),
  itemsSupplied: v.supplies,
  createdAt: iso(addMonths(TODAY, -18)),
}))

// --- Customers -------------------------------------------------------------------

interface CustomerDef {
  name: string
  city: string
  state: IndianState
  industry: string
}
const CUSTOMER_DEFS: CustomerDef[] = [
  { name: "Krishna Sugar Mills Ltd", city: "Kolhapur", state: "Maharashtra", industry: "Sugar" },
  { name: "Jayant Chemicals Pvt Ltd", city: "Vadodara", state: "Gujarat", industry: "Chemical" },
  { name: "Sunrise Pharma Industries", city: "Ahmedabad", state: "Gujarat", industry: "Pharma" },
  { name: "Konkan Refineries Ltd", city: "Ratnagiri", state: "Maharashtra", industry: "Refinery" },
  { name: "Municipal Water Works, Pune", city: "Pune", state: "Maharashtra", industry: "Water Treatment" },
  { name: "Tirupati Sugars & Chemicals", city: "Kurnool", state: "Andhra Pradesh", industry: "Sugar" },
  { name: "Deccan Process Industries", city: "Hyderabad", state: "Telangana", industry: "Chemical" },
  { name: "Nilgiri Pharma Labs", city: "Chennai", state: "Tamil Nadu", industry: "Pharma" },
  { name: "Godavari Water Treatment Corp", city: "Rajahmundry", state: "Andhra Pradesh", industry: "Water Treatment" },
  { name: "Karnataka Sugar Cooperative", city: "Belgaum", state: "Karnataka", industry: "Sugar" },
  { name: "Siddharth Chemicals Ltd", city: "Vapi", state: "Gujarat", industry: "Chemical" },
  { name: "Cauvery Refineries Pvt Ltd", city: "Tiruchirappalli", state: "Tamil Nadu", industry: "Refinery" },
  { name: "Telangana Pharma Industries", city: "Hyderabad", state: "Telangana", industry: "Pharma" },
  { name: "Bhagirathi Water Solutions", city: "Nashik", state: "Maharashtra", industry: "Water Treatment" },
  { name: "Maratha Sugar Works", city: "Satara", state: "Maharashtra", industry: "Sugar" },
  { name: "Gujarat Chem Process Pvt Ltd", city: "Surat", state: "Gujarat", industry: "Chemical" },
  { name: "Southern Pharma Formulations", city: "Bengaluru", state: "Karnataka", industry: "Pharma" },
  { name: "Andhra Refineries Corporation", city: "Visakhapatnam", state: "Andhra Pradesh", industry: "Refinery" },
  { name: "Clearwater Treatment Systems", city: "Chennai", state: "Tamil Nadu", industry: "Water Treatment" },
  { name: "Rajasthan Sugar Mills Ltd", city: "Kota", state: "Rajasthan", industry: "Sugar" },
]
const customers: Customer[] = CUSTOMER_DEFS.map((c, i) => {
  const contactId = id("con")
  return {
    id: id("cust"),
    name: c.name,
    gstin: gstinFor(c.state),
    pan: randomPan(),
    billingAddress: { line1: `${10 + i * 5}, Industrial Area`, city: c.city, state: c.state, pincode: `${500000 + i * 211}` },
    shippingAddress: { line1: `Plant ${i + 1}, Industrial Area`, city: c.city, state: c.state, pincode: `${500000 + i * 211}` },
    contacts: [
      {
        id: contactId,
        name: pick(["Amit Verma", "Sunil Rathi", "Deepak Nair", "Kiran Bhosale", "Manoj Reddy", "Ganesh Pillai"]),
        designation: pick(["Purchase Manager", "Plant Manager", "Procurement Head"]),
        phone: `98${randInt(10000000, 99999999)}`,
        email: `purchase@${c.name.toLowerCase().replace(/[^a-z]+/g, "").slice(0, 16)}.com`,
      },
    ],
    creditDays: pick([15, 30, 45, 60]),
    creditLimit: pick([500000, 1000000, 1500000, 2500000, 4000000]),
    assignedEmployeeId: pick(salesEmployees).id,
    industry: c.industry,
    createdAt: iso(addMonths(TODAY, -randInt(6, 17))),
  }
})

function customerState(customerId: string): IndianState {
  return customers.find((c) => c.id === customerId)!.billingAddress.state
}

// --- Line item helper ------------------------------------------------------------

function makeLineItems(count: number): LineItem[] {
  const chosen = new Set<string>()
  const items: LineItem[] = []
  while (items.length < count) {
    const p = pick(products)
    if (chosen.has(p.id)) continue
    chosen.add(p.id)
    const qty = p.category === "Centrifugal Pump" ? randInt(1, 4) : randInt(2, 20)
    const rateVariance = randFloat(0.95, 1.08)
    items.push({
      id: id("li"),
      productId: p.id,
      description: p.name,
      hsnCode: p.hsnCode,
      qty,
      unit: p.unit,
      rate: round2(p.defaultRate * rateVariance),
      discountPercent: chance(0.3) ? pick([0, 2, 5]) : 0,
      gstPercent: p.gstPercent,
    })
  }
  return items
}

function itemsValue(items: LineItem[], custId: string): number {
  return computeTotals(items, COMPANY.state, customerState(custId)).grandTotal
}

// --- Quotations, conversions, sales targets, follow-ups ---------------------------

const quotations: Quotation[] = []
const salesOrders: SalesOrder[] = []
const purchaseOrders: PurchaseOrder[] = []
const dispatches: Dispatch[] = []
const invoices: Invoice[] = []
const debitNotes: DebitNote[] = []
const auditLog: AuditLogEntry[] = []

function audit(userId: string, module: string, action: AuditLogEntry["action"], recordId: string, recordNumber: string, summary: string, timestamp: Date) {
  auditLog.push({ id: id("aud"), userId, module, action, recordId, recordNumber, summary, timestamp: timestamp.toISOString() })
}

const MONTHS_OF_HISTORY = 15
const START = addMonths(TODAY, -MONTHS_OF_HISTORY)

const QUOTATIONS_TARGET = 62
for (let i = 0; i < QUOTATIONS_TARGET; i++) {
  // Include the current (in-progress) month too — without this, the loop only ever
  // reaches one full month before TODAY, and the month everyone actually opens the
  // dashboard in always reads zero quotations/orders/invoices.
  const monthOffset = randInt(0, MONTHS_OF_HISTORY)
  const isCurrentMonth = monthOffset === MONTHS_OF_HISTORY
  // addMonths(START, monthOffset) keeps START's day-of-month (same as TODAY's), so for the
  // current month it lands on TODAY itself — anchor to day 1 of the month instead, or every
  // date drawn here would fall after TODAY.
  const monthStart = isCurrentMonth ? new Date(TODAY.getFullYear(), TODAY.getMonth(), 1) : addMonths(START, monthOffset)
  const dayCap = isCurrentMonth ? Math.max(0, TODAY.getDate() - 3) : 27
  const date = addDays(monthStart, randInt(0, dayCap))
  const ageDays = Math.floor((TODAY.getTime() - date.getTime()) / 86400000)
  const employee = pick(salesPeople)
  const customer = pick(customers)
  const items = makeLineItems(randInt(1, 4))
  const validTill = addDays(date, pick([15, 30]))

  let status: QuotationStatus
  if (ageDays > 75) {
    status = pickWeighted([
      ["won", 45],
      ["lost", 30],
      ["expired", 25],
    ])
  } else if (ageDays > 30) {
    status = pickWeighted([
      ["won", 35],
      ["negotiation", 20],
      ["lost", 20],
      ["expired", 15],
      ["sent", 10],
    ])
  } else {
    status = pickWeighted([
      ["draft", 15],
      ["sent", 35],
      ["negotiation", 25],
      ["won", 20],
      ["lost", 5],
    ])
  }

  const q: Quotation = {
    id: id("quo"),
    number: genNumber("quotation", date),
    customerId: customer.id,
    contactPersonId: customer.contacts[0]?.id,
    date: iso(date),
    validTill: iso(validTill),
    items,
    terms: "Prices are ex-works Ambernath. Delivery 3-4 weeks from PO. Payment as per agreed credit terms.",
    ownerEmployeeId: employee.id,
    status,
    createdAt: date.toISOString(),
    updatedAt: date.toISOString(),
  }
  quotations.push(q)
  audit(employee.id, "Sales", "create", q.id, q.number, `Quotation ${q.number} created for ${customer.name}`, date)
}

// Convert most "won" quotations into Sales Orders; top up with a few standalone SOs.
const wonQuotations = quotations.filter((q) => q.status === "won")
const SO_TARGET = 36
const materialProgressionByAge = (ageDays: number): MaterialStatus => {
  if (ageDays > 50) return "dispatched"
  if (ageDays > 30) return pickWeighted<MaterialStatus>([
    ["dispatched", 60],
    ["material_ready", 40],
  ])
  if (ageDays > 14) return pickWeighted<MaterialStatus>([
    ["material_ready", 50],
    ["under_process", 50],
  ])
  return pickWeighted<MaterialStatus>([
    ["under_process", 55],
    ["order_placed", 45],
  ])
}

function createSalesOrder(
  customerId: string,
  quotationId: string | undefined,
  employeeId: string,
  items: LineItem[],
  poDate: Date,
  opts?: { forceStatus?: MaterialStatus; stepDays?: [number, number] },
): SalesOrder {
  const poValue = itemsValue(items, customerId)
  const expectedDelivery = addDays(poDate, randInt(20, 40))
  const ageDays = Math.floor((TODAY.getTime() - poDate.getTime()) / 86400000)
  const materialStatus = opts?.forceStatus ?? materialProgressionByAge(ageDays)
  const [stepMin, stepMax] = opts?.stepDays ?? [4, 10]

  const statusLog: MaterialStatusLogEntry[] = [
    { id: id("msl"), status: "order_placed", date: iso(poDate), userId: employeeId, remarks: "Customer PO approved, Sales Order generated." },
  ]
  const progression: MaterialStatus[] = ["under_process", "material_ready", "dispatched"]
  const targetIndex = progression.indexOf(materialStatus)
  let cursor = poDate
  for (let i = 0; i <= targetIndex; i++) {
    cursor = addDays(cursor, randInt(stepMin, stepMax))
    statusLog.push({
      id: id("msl"),
      status: progression[i],
      date: iso(cursor),
      userId: pick([owner, ...salesEmployees]).id,
      remarks:
        progression[i] === "under_process"
          ? "Material sourcing and production in progress."
          : progression[i] === "material_ready"
            ? "Material ready at works, inspection cleared."
            : "Dispatched to customer site.",
    })
  }

  const samplePdfText = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Size 4/Root 1 0 R>>\n%%EOF`
  const base64Pdf = Buffer.from(samplePdfText).toString("base64")

  const so: SalesOrder = {
    id: id("so"),
    number: genNumber("sales_order", poDate),
    customerId,
    quotationId,
    customerPoNumber: `${customers.find((c) => c.id === customerId)!.name.split(" ")[0].slice(0, 4).toUpperCase()}/PO/${poDate.getFullYear()}/${randInt(100, 999)}`,
    customerPoDate: iso(poDate),
    customerPoValue: poValue,
    expectedDeliveryDate: iso(expectedDelivery),
    customerPoFile: {
      id: id("file"),
      name: "customer-po.pdf",
      mimeType: "application/pdf",
      dataUrl: `data:application/pdf;base64,${base64Pdf}`,
      uploadedAt: poDate.toISOString(),
    },
    items,
    materialStatus,
    statusLog,
    ownerEmployeeId: employeeId,
    closed: materialStatus === "dispatched" && ageDays > 60,
    createdAt: poDate.toISOString(),
    updatedAt: statusLog[statusLog.length - 1].date + "T00:00:00.000Z",
  }
  salesOrders.push(so)
  audit(employeeId, "Sales Orders", "create", so.id, so.number, `Sales Order ${so.number} generated from PO ${so.customerPoNumber}`, poDate)
  for (const log of statusLog.slice(1)) {
    audit(log.userId, "Sales Orders", "status_change", so.id, so.number, `Material status changed to "${log.status.replace("_", " ")}"`, new Date(log.date))
  }
  return so
}

for (const q of wonQuotations) {
  if (salesOrders.length >= SO_TARGET) break
  const rawPoDate = addDays(new Date(q.date), randInt(3, 10))
  const poDate = rawPoDate > TODAY ? TODAY : rawPoDate
  const so = createSalesOrder(q.customerId, q.id, q.ownerEmployeeId, q.items, poDate)
  q.convertedToSalesOrderId = so.id
}
// Recent-biased queue so the current and last couple of months are always represented —
// without this, uniform random month picks can (and did) miss the most recent months
// entirely by chance, leaving no Sales Orders in the early order_placed/under_process stages.
const RECENT_MONTH_QUEUE = [14, 14, 14, 13, 13, 12, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
let standaloneIdx = 0
while (salesOrders.length < SO_TARGET) {
  const monthOffset = RECENT_MONTH_QUEUE[standaloneIdx % RECENT_MONTH_QUEUE.length]
  standaloneIdx++
  const dayCap = monthOffset === MONTHS_OF_HISTORY - 1 ? randInt(0, 20) : randInt(0, 27)
  const poDate = addDays(addMonths(START, monthOffset), dayCap)
  const customer = pick(customers)
  createSalesOrder(customer.id, undefined, customer.assignedEmployeeId, makeLineItems(randInt(1, 4)), poDate)
}

// Fast-tracked orders dated early in the current (in-progress) month, forced through to
// "dispatched" with compressed status-log steps. The organic age-based progression above
// can never reach "dispatched" this early in a month that has only just started, which would
// otherwise leave the dashboard's headline "Sales this month" KPI reading ₹0 whenever the
// app is opened before the month's usual order-to-dispatch lag has had time to play out.
const CURRENT_MONTH_TOPUP = 5
for (let i = 0; i < CURRENT_MONTH_TOPUP; i++) {
  const poDate = new Date(TODAY.getFullYear(), TODAY.getMonth(), randInt(1, 4))
  const customer = pick(customers)
  createSalesOrder(customer.id, undefined, customer.assignedEmployeeId, makeLineItems(randInt(1, 4)), poDate, {
    forceStatus: "dispatched",
    stepDays: [2, 4],
  })
}

// --- Vendor Purchase Orders, linked to most Sales Orders --------------------------

const purchaseEmployees = users.filter((u) => u.role === "purchase_employee")
const PO_STATUS_FOR: Record<MaterialStatus, PurchaseOrderStatus[]> = {
  order_placed: ["draft", "sent"],
  under_process: ["sent", "acknowledged"],
  material_ready: ["partially_received", "received"],
  dispatched: ["received", "closed"],
}
for (const so of salesOrders) {
  if (chance(0.15)) continue // a handful of SOs sourced entirely in-house
  const vendor = pick(vendors)
  const orderDate = addDays(new Date(so.createdAt), randInt(1, 5))
  const expected = addDays(orderDate, randInt(10, 25))
  const status = pick(PO_STATUS_FOR[so.materialStatus])
  const po: PurchaseOrder = {
    id: id("po"),
    number: genNumber("purchase_order", orderDate),
    vendorId: vendor.id,
    salesOrderId: so.id,
    orderDate: iso(orderDate),
    expectedDeliveryDate: iso(expected),
    items: so.items.map((it) => ({ ...it, id: id("li"), rate: round2(it.rate * randFloat(0.55, 0.75)) })),
    status,
    createdAt: orderDate.toISOString(),
    updatedAt: orderDate.toISOString(),
  }
  purchaseOrders.push(po)
  audit(pick(purchaseEmployees).id, "Purchase", "create", po.id, po.number, `Vendor PO ${po.number} raised on ${vendor.name}, linked to ${so.number}`, orderDate)

  if (chance(0.25) && (status === "received" || status === "closed")) {
    const dnDate = clampToToday(addDays(expected, 3))
    const dn: DebitNote = {
      id: id("dn"),
      number: genNumber("debit_note", dnDate),
      vendorId: vendor.id,
      purchaseOrderId: po.id,
      date: iso(dnDate),
      reason: pick(["rate_difference", "rejected_material", "short_supply"]),
      amount: round2(randFloat(2000, 25000)),
      remarks: "Adjustment against vendor PO per inspection report.",
      createdAt: dnDate.toISOString(),
    }
    debitNotes.push(dn)
    audit(pick(purchaseEmployees).id, "Purchase", "create", dn.id, dn.number, `Debit Note ${dn.number} raised on ${vendor.name}`, dnDate)
  }
}

// --- Dispatches, for every Sales Order whose material has shipped -----------------

for (const so of salesOrders) {
  if (so.materialStatus !== "dispatched") continue
  const dispatchLog = so.statusLog.find((l) => l.status === "dispatched")!
  const dispatchDate = new Date(dispatchLog.date)
  const partial = chance(0.15)
  const items = so.items.map((it) => ({
    productId: it.productId,
    description: it.description,
    qty: partial ? Math.max(1, Math.floor(it.qty * 0.6)) : it.qty,
    unit: it.unit,
  }))
  const dispatch: Dispatch = {
    id: id("disp"),
    number: genNumber("dispatch", dispatchDate),
    salesOrderId: so.id,
    dispatchDate: iso(dispatchDate),
    transporter: pick(["VRL Logistics", "Safexpress", "TCI Freight", "Gati KWE", "DTDC Cargo"]),
    lrNumber: `LR${randInt(100000, 999999)}`,
    vehicleNumber: `MH-${randInt(10, 49)}-${String.fromCharCode(65 + randInt(0, 25))}${String.fromCharCode(65 + randInt(0, 25))}-${randInt(1000, 9999)}`,
    items,
    partial,
    createdAt: dispatchDate.toISOString(),
  }
  dispatches.push(dispatch)
  audit(dispatchLog.userId, "Dispatch", "create", dispatch.id, dispatch.number, `${partial ? "Partial dispatch" : "Dispatch"} recorded for ${so.number}`, dispatchDate)

  if (partial) {
    const balanceDate = clampToToday(addDays(dispatchDate, randInt(5, 12)))
    const balanceItems = so.items.map((it) => ({
      productId: it.productId,
      description: it.description,
      qty: it.qty - Math.max(1, Math.floor(it.qty * 0.6)),
      unit: it.unit,
    }))
    const balanceDispatch: Dispatch = {
      id: id("disp"),
      number: genNumber("dispatch", balanceDate),
      salesOrderId: so.id,
      dispatchDate: iso(balanceDate),
      transporter: dispatch.transporter,
      lrNumber: `LR${randInt(100000, 999999)}`,
      vehicleNumber: dispatch.vehicleNumber,
      items: balanceItems,
      partial: false,
      createdAt: balanceDate.toISOString(),
    }
    dispatches.push(balanceDispatch)
    audit(dispatchLog.userId, "Dispatch", "create", balanceDispatch.id, balanceDispatch.number, `Balance dispatch recorded for ${so.number}`, balanceDate)
  }
}

// --- Invoices (Proforma + Tax) -----------------------------------------------------

const accountsEmployees = users.filter((u) => u.role === "accounts_employee")

for (const so of salesOrders) {
  const soDate = new Date(so.createdAt)
  if (chance(0.45)) {
    const piDate = addDays(soDate, randInt(1, 4))
    const totals = computeTotals(so.items, COMPANY.state, customerState(so.customerId))
    const pi: Invoice = {
      id: id("inv"),
      number: genNumber("proforma_invoice", piDate),
      type: "proforma",
      salesOrderId: so.id,
      customerId: so.customerId,
      date: iso(piDate),
      dueDate: iso(addDays(piDate, customers.find((c) => c.id === so.customerId)!.creditDays)),
      items: so.items,
      totals,
      status: "unpaid",
      createdAt: piDate.toISOString(),
      updatedAt: piDate.toISOString(),
    }
    invoices.push(pi)
    audit(pick(accountsEmployees).id, "Accounts", "create", pi.id, pi.number, `Proforma Invoice ${pi.number} generated for ${so.number}`, piDate)
  }

  const dispatchForSo = dispatches.filter((d) => d.salesOrderId === so.id).sort((a, b) => a.dispatchDate.localeCompare(b.dispatchDate))
  if (dispatchForSo.length === 0) continue
  const lastDispatch = dispatchForSo[dispatchForSo.length - 1]
  const tiDate = clampToToday(addDays(new Date(lastDispatch.dispatchDate), randInt(0, 2)))
  const customer = customers.find((c) => c.id === so.customerId)!
  const totals = computeTotals(so.items, COMPANY.state, customer.billingAddress.state)
  const ti: Invoice = {
    id: id("inv"),
    number: genNumber("tax_invoice", tiDate),
    type: "tax",
    salesOrderId: so.id,
    customerId: so.customerId,
    dispatchId: lastDispatch.id,
    date: iso(tiDate),
    dueDate: iso(addDays(tiDate, customer.creditDays)),
    items: so.items,
    totals,
    status: "unpaid",
    createdAt: tiDate.toISOString(),
    updatedAt: tiDate.toISOString(),
  }
  invoices.push(ti)
  audit(pick(accountsEmployees).id, "Accounts", "create", ti.id, ti.number, `Tax Invoice ${ti.number} generated for ${so.number}`, tiDate)
}

// --- Credit Notes ------------------------------------------------------------------

const creditNotes: CreditNote[] = []
const taxInvoices = invoices.filter((i) => i.type === "tax")

// Reserve a handful of invoices so every status in the Invoice lifecycle (Unpaid, Partially
// Paid, Paid, Overdue) is guaranteed to appear, rather than left to chance in the simulation.
// The two youngest invoices get their due date pushed out so they read as genuinely "not yet
// due" (Unpaid) rather than leaving it to chance whether the customer's credit days cover it.
const newestFirst = [...taxInvoices].sort((a, b) => b.date.localeCompare(a.date))
const reservedUnpaidIds = new Set(newestFirst.slice(0, 2).map((i) => i.id))
for (const inv of taxInvoices) {
  if (reservedUnpaidIds.has(inv.id)) inv.dueDate = iso(addDays(TODAY, randInt(10, 25)))
}
const reservedPartialIds = new Set(
  newestFirst.filter((i) => !reservedUnpaidIds.has(i.id)).slice(0, 3).map((i) => i.id),
)
for (const inv of taxInvoices) {
  if (reservedPartialIds.has(inv.id)) inv.dueDate = iso(addDays(TODAY, randInt(5, 20)))
}

for (const inv of taxInvoices) {
  if (reservedUnpaidIds.has(inv.id)) continue
  if (!chance(0.12)) continue
  const date = clampToToday(addDays(new Date(inv.date), randInt(3, 15)))
  const amount = round2(inv.totals.grandTotal * randFloat(0.03, 0.08))
  const cn: CreditNote = {
    id: id("cn"),
    number: genNumber("credit_note", date),
    invoiceId: inv.id,
    customerId: inv.customerId,
    date: iso(date),
    reason: pick(["Rate difference adjustment", "Minor shortage on receipt", "Quality deviation credit"]),
    amount,
    createdAt: date.toISOString(),
  }
  creditNotes.push(cn)
  audit(pick(accountsEmployees).id, "Accounts", "create", cn.id, cn.number, `Credit Note ${cn.number} issued against ${inv.number}`, date)
}

// --- Receipts, including split allocations across multiple invoices ---------------

const receipts: Receipt[] = []
const PAYMENT_MODES: PaymentMode[] = ["NEFT", "RTGS", "Cheque", "UPI", "Cash"]

function currentOutstanding(inv: Invoice): number {
  return invoiceOutstanding(inv, receipts, creditNotes)
}

// Group tax invoices by customer so part-payments can span invoices of the same customer.
const invoicesByCustomer = new Map<string, Invoice[]>()
for (const inv of taxInvoices) {
  const list = invoicesByCustomer.get(inv.customerId) ?? []
  list.push(inv)
  invoicesByCustomer.set(inv.customerId, list)
}

for (const [custId, custInvoices] of invoicesByCustomer) {
  const sorted = [...custInvoices].sort((a, b) => a.date.localeCompare(b.date))

  const makeReceipt = (date: Date, allocations: ReceiptAllocation[]): Receipt => {
    const amount = round2(allocations.reduce((s, a) => s + a.amount, 0))
    const rc: Receipt = {
      id: id("rc"),
      number: genNumber("receipt", date),
      customerId: custId,
      date: iso(date),
      mode: pick(PAYMENT_MODES),
      referenceNo: `REF${randInt(100000, 999999)}`,
      bank: pick(["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra Bank"]),
      amount,
      allocations,
      createdAt: date.toISOString(),
    }
    receipts.push(rc)
    audit(pick(accountsEmployees).id, "Accounts", "create", rc.id, rc.number, `Payment Receipt ${rc.number} recorded for ${customers.find((c) => c.id === custId)!.name}`, date)
    return rc
  }

  for (let i = 0; i < sorted.length; i++) {
    const inv = sorted[i]
    if (reservedUnpaidIds.has(inv.id)) continue

    if (reservedPartialIds.has(inv.id)) {
      const outstanding = currentOutstanding(inv)
      if (outstanding > 1) {
        const partAmount = round2(outstanding * randFloat(0.3, 0.6))
        makeReceipt(clampToToday(addDays(new Date(inv.date), randInt(5, 20))), [{ invoiceId: inv.id, amount: partAmount }])
      }
      continue
    }

    const ageDays = Math.floor((TODAY.getTime() - new Date(inv.date).getTime()) / 86400000)
    // Older invoices are much more likely to be settled; the most recent few stay open to populate unpaid/overdue/outstanding views.
    const payProbability = ageDays > 45 ? 0.88 : ageDays > 20 ? 0.45 : 0.12
    if (!chance(payProbability)) continue

    const outstanding = currentOutstanding(inv)
    if (outstanding <= 1) continue
    const firstPaymentDate = clampToToday(addDays(new Date(inv.date), randInt(5, 20)))
    const splitPayment = chance(0.35) && outstanding > 20000

    if (splitPayment) {
      const partAmount = round2(outstanding * randFloat(0.4, 0.6))
      makeReceipt(firstPaymentDate, [{ invoiceId: inv.id, amount: partAmount }])
      if (chance(0.7)) {
        const remaining = round2(currentOutstanding(inv))
        if (remaining > 1) {
          const secondDate = clampToToday(addDays(firstPaymentDate, randInt(7, 20)))
          // Occasionally the balance receipt also tops up the next invoice for the same customer — demonstrates multi-invoice allocation.
          const nextInv = sorted[i + 1]
          if (nextInv && chance(0.25) && currentOutstanding(nextInv) > 0) {
            const nextOutstanding = currentOutstanding(nextInv)
            const towardNext = round2(Math.min(nextOutstanding, nextOutstanding * randFloat(0.3, 0.7)))
            makeReceipt(secondDate, [
              { invoiceId: inv.id, amount: remaining },
              { invoiceId: nextInv.id, amount: towardNext },
            ])
          } else {
            makeReceipt(secondDate, [{ invoiceId: inv.id, amount: remaining }])
          }
        }
      }
    } else {
      makeReceipt(firstPaymentDate, [{ invoiceId: inv.id, amount: outstanding }])
    }
  }
}

// Finalise invoice statuses from actual outstanding, now that all receipts/credit notes exist.
for (const inv of invoices) {
  if (inv.type !== "tax") continue
  const outstanding = invoiceOutstanding(inv, receipts, creditNotes)
  const isOverdue = outstanding > 0.5 && new Date(inv.dueDate) < TODAY
  if (outstanding <= 0.5) inv.status = "paid"
  else if (outstanding < inv.totals.grandTotal - 0.5) inv.status = isOverdue ? "overdue" : "partially_paid"
  else inv.status = isOverdue ? "overdue" : "unpaid"
}

// --- Attendance (last 3 months, weekdays, all users) --------------------------------

const attendance: AttendanceRecord[] = []
const ATTENDANCE_STATUS_WEIGHTS: [AttendanceStatus, number][] = [
  ["present", 82],
  ["half_day", 6],
  ["leave", 5],
  ["wfh", 5],
  ["absent", 2],
]
for (const user of users) {
  let cursor = addMonths(TODAY, -3)
  while (cursor <= TODAY) {
    const day = cursor.getDay()
    if (day !== 0 && day !== 6) {
      const status = pickWeighted(ATTENDANCE_STATUS_WEIGHTS)
      attendance.push({
        id: id("att"),
        employeeId: user.id,
        date: iso(cursor),
        status,
        checkIn: status === "present" || status === "half_day" ? `09:${randInt(0, 29).toString().padStart(2, "0")}` : undefined,
        checkOut:
          status === "present"
            ? `18:${randInt(0, 29).toString().padStart(2, "0")}`
            : status === "half_day"
              ? `13:${randInt(0, 29).toString().padStart(2, "0")}`
              : undefined,
      })
    }
    cursor = addDays(cursor, 1)
  }
}

// --- Sales Targets (monthly, per sales person, for the history window) --------------

const salesTargets: SalesTarget[] = []
for (const emp of salesPeople) {
  const base = emp.role === "sales_manager" ? 2500000 : randInt(900000, 1400000)
  for (let m = 0; m < MONTHS_OF_HISTORY; m++) {
    const monthDate = addMonths(START, m)
    const growth = 1 + m * 0.012
    salesTargets.push({
      id: id("tgt"),
      employeeId: emp.id,
      year: monthDate.getFullYear(),
      month: monthDate.getMonth() + 1,
      targetAmount: Math.round((base * growth) / 1000) * 1000,
    })
  }
}

// --- Follow-ups ----------------------------------------------------------------------

const followUps: FollowUp[] = []
const FOLLOWUP_NOTES = [
  "Discussed pending quotation, customer reviewing internally.",
  "Site visit completed, inspected pump installation for spare requirement.",
  "Called to confirm delivery schedule for open Sales Order.",
  "Shared revised pricing after negotiation on bulk order.",
  "Customer requested extended credit terms for next order.",
  "Followed up on outstanding payment, promised by month-end.",
  "Introduced new mechanical seal range for their process line.",
  "Annual maintenance contract renewal discussion.",
]
for (const customer of customers) {
  const count = randInt(5, 11)
  for (let i = 0; i < count; i++) {
    const date = addDays(TODAY, -randInt(1, 440))
    const hasNext = chance(0.4)
    followUps.push({
      id: id("fu"),
      customerId: customer.id,
      employeeId: customer.assignedEmployeeId,
      type: pickWeighted([
        ["call", 50],
        ["visit", 25],
        ["email", 25],
      ]),
      notes: pick(FOLLOWUP_NOTES),
      date: iso(date),
      nextFollowUpDate: hasNext ? iso(addDays(date, randInt(-160, 10))) : undefined,
      createdAt: date.toISOString(),
    })
  }
}
// Ensure a handful of follow-ups are due today / this week, for the dashboard widget.
for (let i = 0; i < 5; i++) {
  const customer = pick(customers)
  followUps.push({
    id: id("fu"),
    customerId: customer.id,
    employeeId: customer.assignedEmployeeId,
    type: "call",
    notes: "Scheduled follow-up on recent quotation / outstanding payment.",
    date: iso(addDays(TODAY, -randInt(1, 5))),
    nextFollowUpDate: iso(addDays(TODAY, randInt(0, 4))),
    createdAt: addDays(TODAY, -randInt(1, 5)).toISOString(),
  })
}

// --- Numbering series exposed to Settings (current counters per key, this FY) --------

const numberingSeries = Object.keys(numberingState)

// --- Sample bank statement CSV, for the bank-reconciliation simulation --------------

const recentReceipts = receipts.slice(-12)
const csvLines = ["Date,Description,Reference,Credit Amount"]
for (const r of recentReceipts) {
  const custName = customers.find((c) => c.id === r.customerId)!.name
  csvLines.push(`${r.date},"NEFT-${custName}",${r.referenceNo},${r.amount.toFixed(2)}`)
}
// A couple of unmatched lines, so the reconciliation screen has something left to resolve.
csvLines.push(`${iso(addDays(TODAY, -2))},"NEFT-Unknown Sender",REF${randInt(100000, 999999)},${(45000).toFixed(2)}`)
csvLines.push(`${iso(addDays(TODAY, -1))},"RTGS-Unidentified",REF${randInt(100000, 999999)},${(18750).toFixed(2)}`)

// --- Assemble & write -----------------------------------------------------------------

const seed = {
  generatedAt: TODAY.toISOString(),
  company: COMPANY,
  numberingState,
  numberingSeriesKeys: numberingSeries,
  users,
  products,
  vendors,
  customers,
  quotations,
  salesTargets,
  followUps,
  salesOrders,
  purchaseOrders,
  debitNotes,
  dispatches,
  invoices,
  creditNotes,
  receipts,
  attendance,
  auditLog: auditLog.sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
}

const outDir = resolve(__dirname)
mkdirSync(outDir, { recursive: true })
writeFileSync(resolve(outDir, "seed-data.json"), JSON.stringify(seed, null, 2))

const publicDir = resolve(__dirname, "../../../public")
mkdirSync(publicDir, { recursive: true })
writeFileSync(resolve(publicDir, "sample-bank-statement.csv"), csvLines.join("\n"))
const samplePdfText = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Size 4/Root 1 0 R>>\n%%EOF`
writeFileSync(resolve(publicDir, "sample-customer-po.pdf"), samplePdfText)

console.log(`Seed data written: ${outDir}/seed-data.json`)
console.log(
  `Users ${users.length}, Customers ${customers.length}, Vendors ${vendors.length}, Products ${products.length}`,
)
console.log(
  `Quotations ${quotations.length}, Sales Orders ${salesOrders.length}, Purchase Orders ${purchaseOrders.length}, Dispatches ${dispatches.length}`,
)
console.log(
  `Invoices ${invoices.length} (tax ${taxInvoices.length}), Credit Notes ${creditNotes.length}, Debit Notes ${debitNotes.length}, Receipts ${receipts.length}`,
)
console.log(`Attendance records ${attendance.length}, Sales targets ${salesTargets.length}, Follow-ups ${followUps.length}, Audit entries ${auditLog.length}`)
