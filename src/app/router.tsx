import { createBrowserRouter, Navigate } from "react-router-dom"
import { LoginPage } from "@/features/auth/LoginPage"
import { DashboardPage } from "@/features/dashboard/DashboardPage"
import { CustomerDetailPage } from "@/features/customers/CustomerDetailPage"
import { CustomersListPage } from "@/features/customers/CustomersListPage"
import { FollowUpsPage } from "@/features/sales/FollowUpsPage"
import { QuotationDetailPage } from "@/features/sales/QuotationDetailPage"
import { QuotationsListPage } from "@/features/sales/QuotationsListPage"
import { SalesTargetsPage } from "@/features/sales/SalesTargetsPage"
import { SalesOrderDetailPage } from "@/features/sales-orders/SalesOrderDetailPage"
import { SalesOrdersListPage } from "@/features/sales-orders/SalesOrdersListPage"
import { DebitNotesListPage } from "@/features/purchase/DebitNotesListPage"
import { PurchaseOrderDetailPage } from "@/features/purchase/PurchaseOrderDetailPage"
import { PurchaseOrdersListPage } from "@/features/purchase/PurchaseOrdersListPage"
import { VendorsListPage } from "@/features/purchase/VendorsListPage"
import { DispatchListPage } from "@/features/dispatch/DispatchListPage"
import { BankReconciliationPage } from "@/features/accounts/BankReconciliationPage"
import { CreditNotesListPage } from "@/features/accounts/CreditNotesListPage"
import { CustomerLedgerPage } from "@/features/accounts/CustomerLedgerPage"
import { GstReportsPage } from "@/features/accounts/GstReportsPage"
import { InvoiceDetailPage } from "@/features/accounts/InvoiceDetailPage"
import { InvoicesListPage } from "@/features/accounts/InvoicesListPage"
import { PendingPaymentsPage } from "@/features/accounts/PendingPaymentsPage"
import { ReceiptsListPage } from "@/features/accounts/ReceiptsListPage"
import { AttendancePage } from "@/features/attendance/AttendancePage"
import { AuditLogPage } from "@/features/settings/AuditLogPage"
import { CompanySettingsPage } from "@/features/settings/CompanySettingsPage"
import { ProductsPage } from "@/features/settings/ProductsPage"
import { UsersPage } from "@/features/settings/UsersPage"
import { ReportsPage } from "@/features/reports/ReportsPage"
import { DemoWizardPage } from "@/features/demo/DemoWizardPage"
import { Layout } from "./Layout"
import { NoAccessPage } from "./NoAccessPage"
import { RequireAuth } from "./RequireAuth"

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    path: "/",
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "dashboard", element: <DashboardPage /> },
      { path: "demo", element: <DemoWizardPage /> },
      {
        path: "sales/quotations",
        element: (
          <RequireAuth module="sales">
            <QuotationsListPage />
          </RequireAuth>
        ),
      },
      {
        path: "sales/quotations/:id",
        element: (
          <RequireAuth module="sales">
            <QuotationDetailPage />
          </RequireAuth>
        ),
      },
      {
        path: "sales/targets",
        element: (
          <RequireAuth module="sales">
            <SalesTargetsPage />
          </RequireAuth>
        ),
      },
      {
        path: "sales/followups",
        element: (
          <RequireAuth module="sales">
            <FollowUpsPage />
          </RequireAuth>
        ),
      },
      {
        path: "sales-orders",
        element: (
          <RequireAuth module="sales-orders">
            <SalesOrdersListPage />
          </RequireAuth>
        ),
      },
      {
        path: "sales-orders/:id",
        element: (
          <RequireAuth module="sales-orders">
            <SalesOrderDetailPage />
          </RequireAuth>
        ),
      },
      {
        path: "purchase/vendors",
        element: (
          <RequireAuth module="purchase">
            <VendorsListPage />
          </RequireAuth>
        ),
      },
      {
        path: "purchase/orders",
        element: (
          <RequireAuth module="purchase">
            <PurchaseOrdersListPage />
          </RequireAuth>
        ),
      },
      {
        path: "purchase/orders/:id",
        element: (
          <RequireAuth module="purchase">
            <PurchaseOrderDetailPage />
          </RequireAuth>
        ),
      },
      {
        path: "purchase/debit-notes",
        element: (
          <RequireAuth module="purchase">
            <DebitNotesListPage />
          </RequireAuth>
        ),
      },
      {
        path: "dispatch",
        element: (
          <RequireAuth module="dispatch">
            <DispatchListPage />
          </RequireAuth>
        ),
      },
      {
        path: "accounts/invoices",
        element: (
          <RequireAuth module="accounts">
            <InvoicesListPage />
          </RequireAuth>
        ),
      },
      {
        path: "accounts/invoices/:id",
        element: (
          <RequireAuth module="accounts">
            <InvoiceDetailPage />
          </RequireAuth>
        ),
      },
      {
        path: "accounts/credit-notes",
        element: (
          <RequireAuth module="accounts">
            <CreditNotesListPage />
          </RequireAuth>
        ),
      },
      {
        path: "accounts/receipts",
        element: (
          <RequireAuth module="accounts">
            <ReceiptsListPage />
          </RequireAuth>
        ),
      },
      {
        path: "accounts/pending-payments",
        element: (
          <RequireAuth module="accounts">
            <PendingPaymentsPage />
          </RequireAuth>
        ),
      },
      {
        path: "accounts/ledger",
        element: (
          <RequireAuth module="accounts">
            <CustomerLedgerPage />
          </RequireAuth>
        ),
      },
      {
        path: "accounts/gst",
        element: (
          <RequireAuth module="accounts">
            <GstReportsPage />
          </RequireAuth>
        ),
      },
      {
        path: "accounts/bank-reconciliation",
        element: (
          <RequireAuth module="accounts">
            <BankReconciliationPage />
          </RequireAuth>
        ),
      },
      {
        path: "customers",
        element: (
          <RequireAuth module="customers">
            <CustomersListPage />
          </RequireAuth>
        ),
      },
      {
        path: "customers/:id",
        element: (
          <RequireAuth module="customers">
            <CustomerDetailPage />
          </RequireAuth>
        ),
      },
      {
        path: "attendance",
        element: (
          <RequireAuth module="attendance">
            <AttendancePage />
          </RequireAuth>
        ),
      },
      {
        path: "reports",
        element: (
          <RequireAuth module="reports">
            <ReportsPage />
          </RequireAuth>
        ),
      },
      {
        path: "settings",
        element: (
          <RequireAuth module="settings">
            <CompanySettingsPage />
          </RequireAuth>
        ),
      },
      {
        path: "settings/users",
        element: (
          <RequireAuth module="settings">
            <UsersPage />
          </RequireAuth>
        ),
      },
      {
        path: "settings/products",
        element: (
          <RequireAuth module="settings">
            <ProductsPage />
          </RequireAuth>
        ),
      },
      {
        path: "settings/audit-log",
        element: (
          <RequireAuth module="settings">
            <AuditLogPage />
          </RequireAuth>
        ),
      },
      { path: "no-access", element: <NoAccessPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
])
