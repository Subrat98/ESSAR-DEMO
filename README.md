# ESSAR CORPORATION CRM — Front-End Proof of Concept

A complete, clickable front-end POC of a custom CRM for **ESSAR CORPORATION**, a manufacturer of
Mechanical Seals, Centrifugal Pumps & Pump Spares — *"Efficiency in Fluid Transmission."*

Sales, Order Management, Purchase and Accounts are unified behind one idea: **a single Sales Order
Number (SO No.) links the customer PO, supplier PO(s), dispatches, invoices, payments and the
customer ledger.** There is no backend — every screen is fully working against realistic seed data
held in a client-side store and persisted to `localStorage`.

## Quick start

```bash
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`) and sign in with one of the demo
accounts below, or use the "Demo login as…" cards on the login screen.

```bash
npm run build   # type-check + production build
npm run test    # Vitest unit tests (GST calc, receipt allocation, ledger balance)
```

## Demo login credentials

All accounts share the password **`essar@123`**.

| Name | Username | Role | Sees |
|---|---|---|---|
| Rajesh Deshmukh | `rajesh` | Owner / Admin | Everything |
| Vikram Oak | `vikram` | Sales Manager | Sales, orders, team targets & attendance |
| Anita Kulkarni | `anita` | Sales Employee | Only her own quotations, orders, targets |
| Suresh Patil | `suresh` | Sales Employee | Only his own records |
| Priya Sharma | `priya` | Sales Employee | Only her own records |
| Rohan Joshi | `rohan` | Sales Employee | Only his own records |
| Meena Iyer | `meena` | Accounts Employee | Invoices, receipts, ledgers, GST |
| Nitin Gokhale | `nitin` | Accounts Employee | Invoices, receipts, ledgers, GST |
| Sanjay Rane | `sanjay` | Purchase Employee | Vendors, purchase orders, debit notes |
| Kavita Naik | `kavita` | Purchase Employee | Vendors, purchase orders, debit notes |

A role switcher in the top bar lets a presenter log in as any seeded user of a role in one click.

## The guided demo scenario

Open the Dashboard and click **"Run Demo Scenario"** (or navigate to `/demo`). It walks through one
real, end-to-end transaction — every step performs a genuine store action, not a staged animation:

1. A sample Customer PO is pre-attached; pick the customer and generate the Sales Order.
2. A unique SO Number is issued (`ESC/SO/<FY>/00XX`).
3. A Supplier PO is created and linked to that SO, auto-filled from its items — no retyping.
4. Material status advances Under Process → Material Ready → Dispatched, with a delivery challan.
5. A Proforma Invoice and a Tax Invoice are generated, GST computed automatically.
6. A **part-payment** is recorded, then the **balance payment** — invoice status, outstanding and
   the customer ledger update automatically after each.
7. The final screen links straight to the **Customer Ledger** and the **Sales Order 360°** page,
   where every record from steps 1–6 is visible under that one SO number.

The SO 360° page (`/sales-orders/:id`) is the traceability showcase: a horizontal stepper through
nine stages, cards for every linked Customer PO / Supplier PO / Dispatch / Invoice / Payment, a
summary strip with a live progress bar, and a right-hand activity timeline pulled from the audit log.

## What's implemented

- **Sales** — quotations (draft → won/lost/expired, duplicate, print/PDF), one-click conversion to a
  Sales Order, monthly/yearly sales targets per employee with achievement tracking, a customer
  follow-up log with a "due this week" widget.
- **Sales Orders** — customer PO upload (drag-and-drop, previewable, downloadable), auto-generated SO
  number, a material-status pipeline with a dated history log, "Create Supplier PO" from the SO, and
  the SO 360° traceability page.
- **Purchase** — vendor master, purchase orders (standalone or SO-linked) with a date-wise tracking
  view that flags overdue deliveries, debit notes against rate differences / rejections / short supply.
- **Dispatch** — a material-ready queue, delivery-challan creation with **partial dispatch** support
  that automatically advances the linked SO's status.
- **Accounts** — Proforma & Tax Invoices (auto-filled from the SO, correct CGST+SGST vs IGST split,
  HSN codes, amount in words), credit notes, payment receipts with **multi-invoice allocation**
  (one receipt can part-pay several invoices at once), an ageing/outstanding report, a derived
  customer ledger & statement (PDF/Excel export), GST sales/purchase registers, and a simulated bank
  reconciliation screen (matches a sample CSV statement to receipts by reference/amount).
- **Attendance** — daily self-marking, a monthly calendar per employee, and a team summary grid for
  managers/owner.
- **Reports Centre** — one page, every report (sales, conversion, target vs actual, orders by status,
  outstanding/ageing, payments received, purchase date-wise & vendor-wise, supplier pending orders,
  attendance), each exportable to Excel and PDF.
- **Settings** — company profile & logo, bank details, document-numbering prefixes (Indian financial
  year, April–March), users & roles, product master, a searchable audit trail, and **Reset Demo Data**.
- **Design system** — a full light/dark theme on CSS variables, a collapsible sidebar, a command
  palette (⌘K) for global search, toasts on every action, skeleton-free but animated KPI cards, and
  branded, print-ready A4 documents for every outbound document type.

## Demo data

`src/data/seed/generate.ts` is a deterministic generator (fixed seed, fixed "today") that produces
~60 quotations, ~36 Sales Orders in every material status, ~30 vendor POs, ~45 invoices (a genuine
mix of paid / partially paid / unpaid / overdue), ~40 receipts including split multi-invoice
allocations, credit & debit notes, three months of attendance for all ten users, and 15 months of
sales targets — all run through the same `computeTotals` / ledger functions the live app uses, so
GST, outstanding and ledger balances reconcile by construction. Re-run it with `npm run seed`; it
writes `src/data/seed/seed-data.json` plus the sample PO PDF and bank-statement CSV in `public/`.

Use **Settings → Reset Demo Data** at any time to discard session changes and restore this seed.

## Folder structure

```
src/
  app/            router, layout, sidebar, top bar, route guarding
  components/     shared UI: DataTable, StatusBadge, PageHeader, KpiCard, FileUpload,
                  ConfirmDialog, EmptyState, DocumentPreview, PrintableDocument, ui/* (shadcn-style)
  features/       one folder per module — auth, dashboard, sales, customers, sales-orders,
                  purchase, dispatch, accounts, attendance, reports, settings, demo
  store/          Zustand slices (one per domain), combined with persist middleware
  data/seed/      the deterministic generator + its emitted seed-data.json
  types/          every domain interface, in one place
  lib/            pure functions — gst.ts, numbering.ts, ledger.ts, ageing.ts, formatters.ts,
                  permissions.ts, exporters.ts (PDF/Excel)
public/           sample-customer-po.pdf, sample-bank-statement.csv (for the demo & reconciliation)
```

## Swapping in a real backend later

Every mutation goes through a Zustand action (`createSalesOrder`, `recordReceipt`, `createInvoice`, …)
that currently updates local state synchronously. To connect a real API: turn each action into an
`async` function that calls your backend, keep the same call signature, and let the store's `persist`
middleware fall away in favour of refetching from the server. Because `src/lib/*.ts` (GST, numbering,
ledger derivation, ageing) is already pure and backend-agnostic, that business logic can move to the
server unchanged or stay on the client for optimistic UI — either way nothing in `src/features/`
needs to change beyond the data-fetching layer.

## Stack

Vite · React 19 · TypeScript (strict) · React Router · Tailwind CSS v4 · Radix primitives (hand-wrapped,
shadcn-style) · Zustand (+ persist) · react-hook-form + zod · TanStack Table v8 · Recharts · date-fns ·
jsPDF + jspdf-autotable · SheetJS (xlsx) · sonner · framer-motion · Vitest.
