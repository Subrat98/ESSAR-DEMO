import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Plus } from "lucide-react"
import { useMemo, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { exportToExcel } from "@/lib/exporters"
import { formatINR } from "@/lib/formatters"
import { buildLedgerEntries, outstandingBalance } from "@/lib/ledger"
import { useAppStore } from "@/store"
import type { Customer } from "@/types"
import { CustomerForm } from "./CustomerForm"

interface Row extends Customer {
  outstanding: number
  employeeName: string
}

export function CustomersListPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const customers = useAppStore((s) => s.customers)
  const users = useAppStore((s) => s.users)
  const invoices = useAppStore((s) => s.invoices)
  const creditNotes = useAppStore((s) => s.creditNotes)
  const receipts = useAppStore((s) => s.receipts)

  const [formOpen, setFormOpen] = useState(searchParams.get("new") === "1")
  const [editing, setEditing] = useState<Customer | undefined>()

  const rows: Row[] = useMemo(
    () =>
      customers.map((c) => ({
        ...c,
        outstanding: outstandingBalance(buildLedgerEntries(c.id, invoices, creditNotes, receipts)),
        employeeName: users.find((u) => u.id === c.assignedEmployeeId)?.name ?? "—",
      })),
    [customers, invoices, creditNotes, receipts, users],
  )

  const columns: ColumnDef<Row, unknown>[] = [
    {
      accessorKey: "name",
      header: "Customer",
      cell: ({ row }) => (
        <button className="font-semibold text-primary hover:underline" onClick={() => navigate(`/customers/${row.original.id}`)}>
          {row.original.name}
        </button>
      ),
    },
    { accessorKey: "industry", header: "Industry" },
    { accessorFn: (r) => r.billingAddress.state, id: "state", header: "State" },
    { accessorKey: "employeeName", header: "Sales Employee" },
    { accessorKey: "creditDays", header: "Credit Days", cell: ({ row }) => `${row.original.creditDays} days` },
    {
      accessorKey: "outstanding",
      header: () => <span className="block text-right">Outstanding</span>,
      cell: ({ row }) => (
        <span className={`block text-right font-medium ${row.original.outstanding > 0 ? "text-danger" : "text-text"}`}>
          {formatINR(row.original.outstanding, false)}
        </span>
      ),
    },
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
            <DropdownMenuItem onSelect={() => navigate(`/customers/${row.original.id}`)}>View</DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                setEditing(row.original)
                setFormOpen(true)
              }}
            >
              Edit
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Industrial buyers across Sugar, Chemical, Pharma, Refinery and Water Treatment sectors."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined)
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            New Customer
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        searchPlaceholder="Search customers..."
        rowClassName={() => "group"}
        onExport={() =>
          exportToExcel(
            "customers",
            "Customers",
            rows.map((r) => ({
              Name: r.name,
              Industry: r.industry,
              State: r.billingAddress.state,
              GSTIN: r.gstin,
              "Sales Employee": r.employeeName,
              "Credit Days": r.creditDays,
              Outstanding: r.outstanding,
            })),
          )
        }
      />
      <CustomerForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) {
            setEditing(undefined)
            if (searchParams.get("new")) setSearchParams({}, { replace: true })
          }
        }}
        customer={editing}
      />
    </div>
  )
}
