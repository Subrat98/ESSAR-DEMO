import { format } from "date-fns"
import { ClipboardList, ListChecks } from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { FileUpload } from "@/components/FileUpload"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeaderTinted } from "@/components/ui/sheet"
import { LineItemsEditor } from "@/components/LineItemsEditor"
import { SectionTitle } from "@/components/SectionHeading"
import { TotalsSummaryCard } from "@/components/TotalsSummaryCard"
import { useAppStore } from "@/store"
import type { LineItem, UploadedFile } from "@/types"
import { useShallow } from "zustand/react/shallow"

export function SalesOrderForm({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const customers = useAppStore((s) => s.customers)
  const company = useAppStore((s) => s.company)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const salesPeople = useAppStore(useShallow((s) => s.users.filter((u) => u.role === "sales_employee" || u.role === "sales_manager")))
  const createSalesOrder = useAppStore((s) => s.createSalesOrder)

  const [customerId, setCustomerId] = useState("")
  const [ownerEmployeeId, setOwnerEmployeeId] = useState("")
  const [poNumber, setPoNumber] = useState("")
  const [poDate, setPoDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [expectedDelivery, setExpectedDelivery] = useState(format(new Date(Date.now() + 25 * 86400000), "yyyy-MM-dd"))
  const [file, setFile] = useState<UploadedFile | undefined>()
  const [items, setItems] = useState<LineItem[]>([])

  useEffect(() => {
    if (!open) return
    setCustomerId(customers[0]?.id ?? "")
    setOwnerEmployeeId(currentUser?.role === "sales_employee" ? currentUser.id : (salesPeople[0]?.id ?? ""))
    setPoNumber("")
    setPoDate(format(new Date(), "yyyy-MM-dd"))
    setExpectedDelivery(format(new Date(Date.now() + 25 * 86400000), "yyyy-MM-dd"))
    setFile(undefined)
    setItems([])
  }, [open, customers, currentUser, salesPeople])

  const customer = customers.find((c) => c.id === customerId)

  function handleSubmit() {
    if (!customerId || !poNumber.trim() || items.length === 0) {
      toast.error("Select a customer, enter the PO number, and add at least one line item.")
      return
    }
    const so = createSalesOrder({
      customerId,
      customerPoNumber: poNumber,
      customerPoDate: poDate,
      expectedDeliveryDate: expectedDelivery,
      items,
      ownerEmployeeId,
      customerPoFile: file,
    })
    toast.success(`Sales Order ${so.number} generated`, { description: customer?.name })
    onOpenChange(false)
    navigate(`/sales-orders/${so.id}`)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="full">
        <SheetHeaderTinted icon={ClipboardList} title="New Sales Order" />
        <SheetBody className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label required>Customer</Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Owner (Sales Employee)</Label>
              <Select value={ownerEmployeeId} onValueChange={setOwnerEmployeeId} disabled={currentUser?.role === "sales_employee"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {salesPeople.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Customer PO Number</Label>
              <Input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} placeholder="e.g. KSM/PO/2026/0045" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>PO Date</Label>
              <Input type="date" value={poDate} onChange={(e) => setPoDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Expected Delivery Date</Label>
              <Input type="date" value={expectedDelivery} onChange={(e) => setExpectedDelivery(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Customer PO Document</Label>
              <FileUpload value={file} onChange={setFile} />
            </div>
          </section>

          <section>
            <SectionTitle icon={ListChecks} color="primary">Line Items</SectionTitle>
            <div className="mt-3">
              <LineItemsEditor items={items} onChange={setItems} />
            </div>
          </section>

          {customer && items.length > 0 && <TotalsSummaryCard items={items} companyState={company.state} customerState={customer.billingAddress.state} />}
        </SheetBody>
        <SheetFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Generate Sales Order</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
