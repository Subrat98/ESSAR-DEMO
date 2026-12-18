import { Package, Plus } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import type { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeaderTinted } from "@/components/ui/sheet"
import { DataTable } from "@/components/DataTable"
import { PageHeader } from "@/components/PageHeader"
import { exportToExcel } from "@/lib/exporters"
import { formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { Product, ProductCategory } from "@/types"

const CATEGORIES: ProductCategory[] = ["Mechanical Seal", "Centrifugal Pump", "Pump Spare"]

export function ProductsPage() {
  const products = useAppStore((s) => s.products)
  const addProduct = useAppStore((s) => s.addProduct)
  const updateProduct = useAppStore((s) => s.updateProduct)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | undefined>()

  const [name, setName] = useState("")
  const [category, setCategory] = useState<ProductCategory>("Mechanical Seal")
  const [hsnCode, setHsnCode] = useState("8484")
  const [unit, setUnit] = useState("Nos")
  const [defaultRate, setDefaultRate] = useState(0)
  const [gstPercent, setGstPercent] = useState(18)

  useEffect(() => {
    if (!formOpen) return
    setName(editing?.name ?? "")
    setCategory(editing?.category ?? "Mechanical Seal")
    setHsnCode(editing?.hsnCode ?? "8484")
    setUnit(editing?.unit ?? "Nos")
    setDefaultRate(editing?.defaultRate ?? 0)
    setGstPercent(editing?.gstPercent ?? 18)
  }, [formOpen, editing])

  function handleSubmit() {
    if (!name.trim()) {
      toast.error("Product name is required")
      return
    }
    const payload = { name, category, hsnCode, unit, defaultRate, gstPercent }
    if (editing) {
      updateProduct(editing.id, payload)
      toast.success("Product updated")
    } else {
      addProduct(payload)
      toast.success("Product added")
    }
    setFormOpen(false)
  }

  const columns: ColumnDef<Product, unknown>[] = [
    { accessorKey: "name", header: "Product", cell: ({ row }) => <span className="font-medium text-text">{row.original.name}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <Badge variant="neutral">{row.original.category}</Badge> },
    { accessorKey: "hsnCode", header: "HSN Code" },
    { accessorKey: "unit", header: "Unit" },
    { accessorKey: "defaultRate", header: () => <span className="block text-right">Default Rate</span>, cell: ({ row }) => <span className="block text-right">{formatINR(row.original.defaultRate, false)}</span> },
    { accessorKey: "gstPercent", header: () => <span className="block text-right">GST %</span>, cell: ({ row }) => <span className="block text-right">{row.original.gstPercent}%</span> },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setEditing(row.original)
            setFormOpen(true)
          }}
        >
          Edit
        </Button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Products"
        description="Mechanical seals, centrifugal pumps and pump spares master, with HSN codes and default GST."
        actions={
          <Button
            onClick={() => {
              setEditing(undefined)
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" /> New Product
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={products}
        searchPlaceholder="Search products..."
        onExport={() => exportToExcel("products", "Products", products.map((p) => ({ Name: p.name, Category: p.category, HSN: p.hsnCode, Unit: p.unit, Rate: p.defaultRate, "GST%": p.gstPercent })))}
      />

      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent size="full">
          <SheetHeaderTinted icon={Package} title={editing ? "Edit Product" : "New Product"} />
          <SheetBody className="mx-auto flex w-full max-w-2xl flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label required>Product Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as ProductCategory)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label required>HSN Code</Label>
                <Input value={hsnCode} onChange={(e) => setHsnCode(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>Unit</Label>
                <Input value={unit} onChange={(e) => setUnit(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>Default Rate (₹)</Label>
                <Input type="number" value={defaultRate} onChange={(e) => setDefaultRate(Number(e.target.value) || 0)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>GST %</Label>
                <Input type="number" value={gstPercent} onChange={(e) => setGstPercent(Number(e.target.value) || 0)} />
              </div>
            </div>
          </SheetBody>
          <SheetFooter>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>{editing ? "Save Changes" : "Create Product"}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
