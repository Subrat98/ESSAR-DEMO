import {
  AlertTriangle,
  Banknote,
  Boxes,
  CalendarCheck,
  CalendarOff,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  Landmark,
  LineChart,
  Package,
  PieChart,
  PlayCircle,
  Receipt,
  ShoppingCart,
  Target,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  UserX,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { KpiCard } from "@/components/KpiCard"
import { PageHeader } from "@/components/PageHeader"
import { SectionTitle, sectionBorder } from "@/components/SectionHeading"
import { formatINR, formatINRCompact } from "@/lib/formatters"
import { canAccessModule } from "@/lib/permissions"
import { useAppStore } from "@/store"
import { EmployeePerformanceChart, GstTrendChart, Meter, RankedBarList, SalesTrendChart, SegmentedBar } from "./charts"
import { useAlerts } from "./useAlerts"
import { useDashboardData } from "./useDashboardData"

const STATUS_LABELS: Record<string, string> = {
  order_placed: "Order Placed",
  under_process: "Under Process",
  material_ready: "Material Ready",
  dispatched: "Dispatched",
  draft: "Draft",
  sent: "Sent",
  acknowledged: "Acknowledged",
  partially_received: "Partially Received",
  received: "Received",
  closed: "Closed",
  cancelled: "Cancelled",
}

export function DashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const data = useDashboardData()
  const alerts = useAlerts()

  if (!currentUser) return null
  const role = currentUser.role
  const showSales = canAccessModule(role, "sales")
  const showAccounts = canAccessModule(role, "accounts")
  const showPurchase = canAccessModule(role, "purchase")
  const showAttendance = canAccessModule(role, "attendance")

  return (
    <div>
      <div className="relative mb-6 overflow-hidden rounded-[var(--radius-card)] bg-accent p-6 text-white shadow-[var(--shadow-soft)] sm:p-8">
        {/* Animated background decoration — drifting gradient blobs, a subtle panning dot-grid, and a looping wave to echo the "fluid transmission" brand */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="hero-grid absolute inset-0 opacity-60" />
          <div className="hero-blob-1 absolute -left-16 -top-24 h-80 w-80 rounded-full bg-primary/60 blur-3xl" />
          <div className="hero-blob-2 absolute -bottom-28 right-0 h-96 w-96 rounded-full bg-white/20 blur-3xl" />
          <div className="hero-blob-3 absolute right-20 top-0 h-56 w-56 rounded-full bg-primary/50 blur-2xl" />
          <div className="hero-shine absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-16 overflow-hidden opacity-80">
            <svg className="hero-wave-track h-full w-[200%]" viewBox="0 0 200 20" preserveAspectRatio="none">
              <path
                d="M0,14 C25,6 25,22 50,14 C75,6 75,22 100,14 C125,6 125,22 150,14 C175,6 175,22 200,14 L200,20 L0,20 Z"
                fill="rgba(255,255,255,0.16)"
              />
            </svg>
          </div>
        </div>
        <div className="relative max-w-2xl">
          <h2 className="text-xl font-bold leading-snug tracking-tight sm:text-2xl">
            One system. One Sales Order Number. One view of the business.
          </h2>
          <p className="mt-2 text-sm text-white/75">
            This live proof of concept is built around ESSAR&rsquo;s own workflow. Open <strong className="text-white">Sales Orders</strong> and
            run a complete transaction, then return here and watch every figure update.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={() => navigate("/demo")}>
              <PlayCircle className="h-4 w-4" />
              Auto-play guided demo
            </Button>
            <Button variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10" onClick={() => navigate("/sales-orders")}>
              Try it yourself
            </Button>
          </div>
        </div>
      </div>

      <PageHeader
        title={`Welcome back, ${currentUser.name.split(" ")[0]}`}
        description="Here's how the business is tracking today."
      />

      {alerts.length > 0 && (
        <Card className="mb-6 border-warning/30 bg-warning-soft/40">
          <CardContent className="flex flex-wrap items-center gap-3 py-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
            <p className="text-sm font-medium text-text">
              {alerts.length} item{alerts.length > 1 ? "s" : ""} need attention
            </p>
            <div className="flex flex-wrap gap-2">
              {alerts.slice(0, 3).map((a) => (
                <button
                  key={a.id}
                  onClick={() => navigate(a.href)}
                  className="rounded-full border border-warning/40 bg-surface px-3 py-1 text-xs font-medium text-text hover:bg-surface-muted"
                >
                  {a.title}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {showSales && (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Sales this month"
              value={data.totalSalesThisMonth}
              format={(n) => formatINRCompact(n)}
              icon={TrendingUp}
              color="primary"
              trend={data.salesTrend}
              trendLabel="vs last month"
              sparkline={data.monthlySales.slice(-6).map((m) => m.value)}
              onClick={() => navigate("/accounts/invoices")}
            />
            <KpiCard
              label="Sales Orders open"
              value={data.scopedSOCount}
              icon={ClipboardList}
              color="info"
              onClick={() => navigate("/sales-orders")}
            />
            <KpiCard
              label="Quotation conversion"
              value={data.conversionPct}
              format={(n) => `${Math.round(n)}%`}
              icon={FileSpreadsheet}
              color="accent"
              onClick={() => navigate("/sales/quotations")}
            />
            <KpiCard label="Outstanding" value={data.totalOutstanding} format={(n) => formatINRCompact(n)} icon={Banknote} color="danger" onClick={() => navigate("/accounts/pending-payments")} />
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2" style={sectionBorder("primary")}>
              <CardHeader>
                <SectionTitle icon={LineChart} color="primary">Monthly Sales</SectionTitle>
              </CardHeader>
              <CardContent>
                <SalesTrendChart data={data.monthlySales} lastYear={data.lastYearSales} />
              </CardContent>
            </Card>
            <Card style={sectionBorder("info")}>
              <CardHeader>
                <SectionTitle icon={PieChart} color="info">Orders by Status</SectionTitle>
              </CardHeader>
              <CardContent>
                <RankedBarList
                  data={data.ordersByStatus.map((o) => ({ label: STATUS_LABELS[o.status], value: o.count }))}
                />
              </CardContent>
            </Card>
          </div>

          {data.employeePerformance.length > 0 && (
            <Card className="mb-6" style={sectionBorder("accent")}>
              <CardHeader>
                <SectionTitle icon={Target} color="accent">Employee Sales vs Target (this month)</SectionTitle>
              </CardHeader>
              <CardContent>
                <EmployeePerformanceChart data={data.employeePerformance} />
              </CardContent>
            </Card>
          )}
        </>
      )}

      {showAccounts && (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Invoices generated" value={data.invoiceCount} icon={Receipt} color="primary" onClick={() => navigate("/accounts/invoices")} />
            <KpiCard label="Invoice value" value={data.invoiceValue} format={(n) => formatINRCompact(n)} icon={Banknote} color="info" onClick={() => navigate("/accounts/invoices")} />
            <KpiCard label="Payments overdue" value={data.overdueValue} format={(n) => formatINRCompact(n)} icon={AlertTriangle} color="danger" onClick={() => navigate("/accounts/invoices")} />
            <KpiCard label="Customer Outstanding" value={data.totalOutstanding} format={(n) => formatINRCompact(n)} icon={Users} color="warning" onClick={() => navigate("/accounts/pending-payments")} />
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card style={sectionBorder("success")}>
              <CardHeader>
                <SectionTitle icon={CreditCard} color="success">Invoice Value — Paid / Pending / Overdue</SectionTitle>
              </CardHeader>
              <CardContent>
                <SegmentedBar
                  segments={[
                    { label: "Paid", value: data.paidValue, color: "var(--color-success)" },
                    { label: "Pending", value: data.pendingValue, color: "var(--color-warning)" },
                    { label: "Overdue", value: data.overdueValue, color: "var(--color-danger)" },
                  ]}
                />
              </CardContent>
            </Card>
            <Card style={sectionBorder("danger")}>
              <CardHeader>
                <SectionTitle icon={Users} color="danger">Top Outstanding Customers</SectionTitle>
              </CardHeader>
              <CardContent>
                {data.outstandingByCustomer.length === 0 ? (
                  <p className="py-6 text-center text-sm text-text-muted">No outstanding balances — all caught up.</p>
                ) : (
                  <RankedBarList data={data.outstandingByCustomer.map((c) => ({ label: c.customer, value: c.outstanding }))} valueFormat={(v) => formatINRCompact(v)} />
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="mb-6" style={sectionBorder("accent")}>
            <CardHeader>
              <SectionTitle icon={Landmark} color="accent">GST — Output vs Input</SectionTitle>
            </CardHeader>
            <CardContent>
              <GstTrendChart data={data.gstSummary} />
            </CardContent>
          </Card>
        </>
      )}

      {showPurchase && (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard label="Purchase value" value={data.purchaseValue} format={(n) => formatINRCompact(n)} icon={ShoppingCart} color="primary" onClick={() => navigate("/purchase/orders")} />
            <KpiCard label="Pending supplier orders" value={data.pendingSupplierOrders.length} icon={Boxes} color="warning" onClick={() => navigate("/purchase/orders")} />
            <KpiCard
              label="POs received"
              value={data.poStatusCounts.received + data.poStatusCounts.closed}
              icon={Package}
              color="success"
              onClick={() => navigate("/purchase/orders")}
            />
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card style={sectionBorder("primary")}>
              <CardHeader>
                <SectionTitle icon={ClipboardList} color="primary">Purchase Orders by Status</SectionTitle>
              </CardHeader>
              <CardContent>
                <RankedBarList
                  data={Object.entries(data.poStatusCounts)
                    .filter(([, v]) => v > 0)
                    .map(([k, v]) => ({ label: STATUS_LABELS[k] ?? k, value: v }))}
                />
              </CardContent>
            </Card>
            <Card style={sectionBorder("warning")}>
              <CardHeader>
                <SectionTitle icon={Truck} color="warning">Pending Supplier Orders</SectionTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {data.pendingSupplierOrders.length === 0 ? (
                  <p className="py-6 text-center text-sm text-text-muted">No pending supplier orders.</p>
                ) : (
                  data.pendingSupplierOrders.map((po) => (
                    <button
                      key={po.id}
                      onClick={() => navigate(`/purchase/orders/${po.id}`)}
                      className={`flex items-center justify-between rounded-[8px] border-l-2 px-3 py-2 text-left text-sm hover:bg-surface-muted ${po.late ? "border-danger bg-danger-soft/30" : "border-transparent"}`}
                    >
                      <span>
                        <span className="font-medium text-primary">{po.number}</span>
                        <span className="text-text-muted"> · {po.vendor}</span>
                      </span>
                      <span className={po.late ? "text-xs font-medium text-danger" : "text-xs text-text-muted"}>{po.expectedDeliveryDate}</span>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {showAttendance && (
        <Card style={sectionBorder("success")}>
          <CardHeader>
            <SectionTitle icon={CalendarCheck} color="success">Attendance</SectionTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-success" />
                <span className="text-sm text-text">{data.attendanceToday.present} Present</span>
              </div>
              <div className="flex items-center gap-2">
                <CalendarOff className="h-4 w-4 text-warning" />
                <span className="text-sm text-text">{data.attendanceToday.leave} On Leave</span>
              </div>
              <div className="flex items-center gap-2">
                <UserX className="h-4 w-4 text-danger" />
                <span className="text-sm text-text">{data.attendanceToday.absent} Absent</span>
              </div>
            </div>
            <Meter label="This month's attendance" value={data.attendancePct} max={100} color="var(--color-success)" />
          </CardContent>
        </Card>
      )}

      <p className="mt-6 text-center text-xs text-text-muted">
        Total trailing-12-month sales: {formatINR(data.totalSalesYear, false)}.
      </p>
    </div>
  )
}
