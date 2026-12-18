import { format } from "date-fns"
import { ListChecks, Package } from "lucide-react"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeaderTinted } from "@/components/ui/sheet"
import { LineItemsEditor } from "@/components/LineItemsEditor"
import { SectionTitle } from "@/components/SectionHeading"
import { round2 } from "@/lib/gst"
import { useAppStore } from "@/store"
import type { LineItem } from "@/types"

export function PurchaseOrderForm({
  open,
  onOpenChange,
  salesOrderId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  salesOrderId?: string
}) {
  const navigate = useNavigate()
  const vendors = useAppStore((s) => s.vendors)
  const salesOrder = useAppStore((s) => s.salesOrders.find((so) => so.id === salesOrderId))
  const createPurchaseOrder = useAppStore((s) => s.createPurchaseOrder)

  const [vendorId, setVendorId] = useState("")
  const [orderDate, setOrderDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [expectedDelivery, setExpectedDelivery] = useState(format(new Date(Date.now() + 15 * 86400000), "yyyy-MM-dd"))
  const [items, setItems] = useState<LineItem[]>([])

  useEffect(() => {
    if (!open) return
    setVendorId(vendors[0]?.id ?? "")
    setOrderDate(format(new Date(), "yyyy-MM-dd"))
    setExpectedDelivery(format(new Date(Date.now() + 15 * 86400000), "yyyy-MM-dd"))
    if (salesOrder) {
      // Auto-fill from the Sales Order — vendor cost estimated at ~65% of the customer rate, editable below.
      setItems(salesOrder.items.map((it) => ({ ...it, rate: round2(it.rate * 0.65) })))
    } else {
      setItems([])
    }
  }, [open, vendors, salesOrder])

  function handleSubmit() {
    if (!vendorId || items.length === 0) {
      toast.error("Select a vendor and add at least one line item.")
      return
    }
    const po = createPurchaseOrder({ vendorId, salesOrderId, orderDate, expectedDeliveryDate: expectedDelivery, items })
    toast.success(`Purchase Order ${po.number} created`, {
      action: { label: "View", onClick: () => navigate(`/purchase/orders/${po.id}`) },
    })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="full">
        <SheetHeaderTinted icon={Package} title={salesOrder ? `New Vendor PO — linked to ${salesOrder.number}` : "New Vendor Purchase Order"} />
        <SheetBody className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label required>Vendor</Label>
              <Select value={vendorId} onValueChange={setVendorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Order Date</Label>
              <Input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Expected Delivery</Label>
              <Input type="date" value={expectedDelivery} onChange={(e) => setExpectedDelivery(e.target.value)} />
            </div>
          </section>

          <section>
            <SectionTitle icon={ListChecks} color="primary">Line Items</SectionTitle>
            <div className="mt-3">
              <LineItemsEditor items={items} onChange={setItems} />
            </div>
          </section>
        </SheetBody>
        <SheetFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Create Purchase Order</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
