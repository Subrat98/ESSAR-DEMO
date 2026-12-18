import { nanoid } from "nanoid"
import type { StateCreator } from "zustand"
import { nextDocNumber } from "@/lib/numbering"
import type { AppState, MastersSlice } from "../types"

export const createMastersSlice: StateCreator<AppState, [], [], MastersSlice> = (set, get) => ({
  company: {
    name: "ESSAR CORPORATION",
    tagline: "Efficiency in Fluid Transmission",
    address: { line1: "", city: "", state: "Maharashtra", pincode: "" },
    gstin: "",
    pan: "",
    bankName: "",
    bankAccountNo: "",
    bankIfsc: "",
    bankBranch: "",
    invoiceTerms: "",
    state: "Maharashtra",
  },
  numberingState: {},
  customPrefixes: {},
  users: [],
  customers: [],
  vendors: [],
  products: [],

  generateNumber: (key, date = new Date()) => {
    const { numberingState, customPrefixes } = get()
    const { number, nextState } = nextDocNumber(numberingState, key, date, "ESC", customPrefixes)
    set({ numberingState: nextState })
    return number
  },

  updateCompanySettings: (patch) => {
    set((s) => ({ company: { ...s.company, ...patch } }))
    get().logAudit("Settings", "update", "company", undefined, "Company profile updated")
  },

  updateNumberingPrefix: (key, prefix) => {
    set((s) => ({ customPrefixes: { ...s.customPrefixes, [key]: prefix } }))
    get().logAudit("Settings", "update", key, undefined, `Numbering prefix for ${key} changed to "${prefix}"`)
  },

  addCustomer: (data) => {
    const customer = { ...data, id: nanoid(8), createdAt: new Date().toISOString() }
    set((s) => ({ customers: [...s.customers, customer] }))
    get().logAudit("Customers", "create", customer.id, customer.name, `Customer "${customer.name}" added`)
    return customer
  },
  updateCustomer: (id, patch) => {
    set((s) => ({ customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
    get().logAudit("Customers", "update", id, patch.name, "Customer details updated")
  },

  addVendor: (data) => {
    const vendor = { ...data, id: nanoid(8), createdAt: new Date().toISOString() }
    set((s) => ({ vendors: [...s.vendors, vendor] }))
    get().logAudit("Purchase", "create", vendor.id, vendor.name, `Vendor "${vendor.name}" added`)
    return vendor
  },
  updateVendor: (id, patch) => {
    set((s) => ({ vendors: s.vendors.map((v) => (v.id === id ? { ...v, ...patch } : v)) }))
    get().logAudit("Purchase", "update", id, patch.name, "Vendor details updated")
  },

  addProduct: (data) => {
    const product = { ...data, id: nanoid(8), createdAt: new Date().toISOString() }
    set((s) => ({ products: [...s.products, product] }))
    get().logAudit("Settings", "create", product.id, product.name, `Product "${product.name}" added`)
    return product
  },
  updateProduct: (id, patch) => {
    set((s) => ({ products: s.products.map((p) => (p.id === id ? { ...p, ...patch } : p)) }))
    get().logAudit("Settings", "update", id, patch.name, "Product updated")
  },

  addUser: (data) => {
    const user = { ...data, id: nanoid(8), createdAt: new Date().toISOString() }
    set((s) => ({ users: [...s.users, user] }))
    get().logAudit("Settings", "create", user.id, user.name, `User "${user.name}" added`)
    return user
  },
  updateUser: (id, patch) => {
    set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }))
    get().logAudit("Settings", "update", id, patch.name, "User updated")
  },
})
