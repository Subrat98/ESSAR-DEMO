import type { ColumnDef } from "@tanstack/react-table"
import { AlarmClock, CheckCircle2, Copy, FileText, MoreHorizontal, Plus, Repeat, TrendingUp } from "lucide-react"
import { useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DataTable } from "@/components/DataTable"
import { KpiCard } from "@/components/KpiCard"
import { PageHeader } from "@/components/PageHeader"
import { StatusBadge } from "@/components/StatusBadge"
import { computeTotals } from "@/lib/gst"
import { exportToExcel } from "@/lib/exporters"
import { formatDate, formatINR, formatINRCompact } from "@/lib/formatters"
import { isOwnScopeRole } from "@/lib/permissions"
import { useAppStore } from "@/store"
import type { Quotation, QuotationStatus } from "@/types"
import { ConvertToSalesOrderDialog } from "./ConvertToSalesOrderDialog"
import { QuotationForm } from "./QuotationForm"

const STATUS_OPTIONS: QuotationStatus[] = ["draft", "sent", "negotiation", "won", "lost", "expired"]

interface Row extends Quotation {
  customerName: string
  employeeName: string
  value: number
}

export function QuotationsListPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const quotations = useAppStore((s) => s.quotations)
  const customers = useAppStore((s) => s.customers)
  const users = useAppStore((s) => s.users)
  const company = useAppStore((s) => s.company)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const duplicateQuotation = useAppStore((s) => s.duplicateQuotation)
  const setQuotationStatus = useAppStore((s) => s.setQuotationStatus)

  const [formOpen, setFormOpen] = useState(searchParams.get("new") === "1")
  const [editing, setEditing] = useState<Quotation | undefined>()
  const [converting, setConverting] = useState<Quotation | undefined>()

  const rows: Row[] = useMemo(() => {
    const scoped = currentUser && isOwnScopeRole(currentUser.role) ? quotations.filter((q) => q.ownerEmployeeId === currentUser.id) : quotations
    return scoped.map((q) => {
      const customer = customers.find((c) => c.id === q.customerId)
      const value = customer ? computeTotals(q.items, company.state, customer.billingAddress.state).grandTotal : 0
      return { ...q, customerName: customer?.name ?? "—", employeeName: users.find((u) => u.id === q.ownerEmployeeId)?.name ?? "—", value }
    })
  }, [quotations, customers, users, company, currentUser])

  const summary = useMemo(() => {
    const now = new Date()
    const in7Days = new Date(Date.now() + 7 * 86400000)
    const openValue = rows.filter((r) => r.status === "draft" || r.status === "sent" || r.status === "negotiation").reduce((sum, r) => sum + r.value, 0)
    const wonThisMonth = rows
      .filter((r) => r.status === "won" && new Date(r.date).getMonth() === now.getMonth() && new Date(r.date).getFullYear() === now.getFullYear())
      .reduce((sum, r) => sum + r.value, 0)
    const expiringSoon = rows.filter((r) => {
      if (r.status === "won" || r.status === "lost" || r.status === "expired") return false
      const validTill = new Date(r.validTill)
      return validTill >= now && validTill <= in7Days
    }).length
    return { total: rows.length, openValue, wonThisMonth, expiringSoon }
  }, [rows])

  const columns: ColumnDef<Row, unknown>[] = [
    {
      accessorKey: "number",
      header: "Quotation No.",
      cell: ({ row }) => (
        <button className="font-semibold text-primary hover:underline" onClick={() => navigate(`/sales/quotations/${row.original.id}`)}>
          {row.original.number}
        </button>
      ),
    },
    { accessorKey: "customerName", header: "Customer" },
    { accessorKey: "date", header: "Date", cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: "validTill", header: "Valid Till", cell: ({ row }) => formatDate(row.original.validTill) },
    { accessorKey: "employeeName", header: "Owner" },
    { accessorKey: "value", header: () => <span className="block text-right">Value</span>, cell: ({ row }) => <span className="block text-right font-medium">{formatINR(row.original.value, false)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => navigate(`/sales/quotations/${row.original.id}`)}>View / Print</DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                setEditing(row.original)
                setFormOpen(true)
              }}
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => duplicateQuotation(row.original.id)}>
              <Copy className="h-4 w-4" /> Duplicate
            </DropdownMenuItem>
            {!row.original.convertedToSalesOrderId && row.original.status !== "lost" && row.original.status !== "expired" && (
              <DropdownMenuItem onSelect={() => setConverting(row.original)}>
                <Repeat className="h-4 w-4" /> Convert to Sales Order
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Set Status</DropdownMenuLabel>
            {STATUS_OPTIONS.map((status) => (
              <DropdownMenuItem key={status} onSelect={() => setQuotationStatus(row.original.id, status)}>
                <StatusBadge status={status} />
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Quotations"
        description="Employee-wise quotation creation, tracking and conversion to Sales Orders."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined)
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            New Quotation
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Quotations" value={summary.total} icon={FileText} color="primary" />
        <KpiCard label="Open Pipeline Value" value={summary.openValue} format={(n) => formatINRCompact(n)} icon={TrendingUp} color="info" />
        <KpiCard label="Won This Month" value={summary.wonThisMonth} format={(n) => formatINRCompact(n)} icon={CheckCircle2} color="success" />
        <KpiCard label="Expiring in 7 Days" value={summary.expiringSoon} icon={AlarmClock} color="warning" />
      </div>

      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search quotations..."
        rowClassName={() => "group"}
        onExport={() =>
          exportToExcel(
            "quotations",
            "Quotations",
            rows.map((r) => ({ Number: r.number, Customer: r.customerName, Date: r.date, "Valid Till": r.validTill, Owner: r.employeeName, Value: r.value, Status: r.status })),
          )
        }
      />
      <QuotationForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) {
            setEditing(undefined)
            if (searchParams.get("new")) setSearchParams({}, { replace: true })
          }
        }}
        quotation={editing}
      />
      {converting && <ConvertToSalesOrderDialog open={!!converting} onOpenChange={(o) => !o && setConverting(undefined)} quotation={converting} />}
    </div>
  )
}
