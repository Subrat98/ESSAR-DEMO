import type { ColumnDef } from "@tanstack/react-table"
import { MoreHorizontal, Plus } from "lucide-react"
import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { exportToExcel } from "@/lib/exporters"
import { useAppStore } from "@/store"
import type { Vendor } from "@/types"
import { VendorForm } from "./VendorForm"

export function VendorsListPage() {
  const vendors = useAppStore((s) => s.vendors)
  const [searchParams, setSearchParams] = useSearchParams()
  const [formOpen, setFormOpen] = useState(searchParams.get("new") === "1")
  const [editing, setEditing] = useState<Vendor | undefined>()

  const columns: ColumnDef<Vendor, unknown>[] = [
    { accessorKey: "name", header: "Vendor", cell: ({ row }) => <span className="font-semibold text-text">{row.original.name}</span> },
    { accessorKey: "gstin", header: "GSTIN" },
    { accessorFn: (r) => r.address.city, id: "city", header: "City" },
    { accessorFn: (r) => r.address.state, id: "state", header: "State" },
    {
      id: "itemsSupplied",
      header: "Supplies",
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.itemsSupplied.map((i) => (
            <Badge key={i} variant="neutral">
              {i}
            </Badge>
          ))}
        </div>
      ),
    },
    { accessorKey: "paymentTermDays", header: "Payment Terms", cell: ({ row }) => `${row.original.paymentTermDays} days` },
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
        title="Vendors"
        description="Supplier master for castings, machining, seal faces, bearings and motors."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined)
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" /> New Vendor
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={vendors}
        searchPlaceholder="Search vendors..."
        rowClassName={() => "group"}
        onExport={() => exportToExcel("vendors", "Vendors", vendors.map((v) => ({ Name: v.name, GSTIN: v.gstin, City: v.address.city, State: v.address.state, "Payment Terms": v.paymentTermDays })))}
      />
      <VendorForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) {
            setEditing(undefined)
            if (searchParams.get("new")) setSearchParams({}, { replace: true })
          }
        }}
        vendor={editing}
      />
    </div>
  )
}
