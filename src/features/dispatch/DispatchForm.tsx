import { format } from "date-fns"
import { Package, Truck } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeaderTinted } from "@/components/ui/sheet"
import { SectionCard } from "@/components/SectionHeading"
import { useAppStore } from "@/store"
import type { SalesOrder } from "@/types"
import { useShallow } from "zustand/react/shallow"

export function DispatchForm({ open, onOpenChange, salesOrder }: { open: boolean; onOpenChange: (open: boolean) => void; salesOrder: SalesOrder }) {
  const createDispatch = useAppStore((s) => s.createDispatch)
  const dispatches = useAppStore(useShallow((s) => s.dispatches.filter((d) => d.salesOrderId === salesOrder.id)))

  const alreadyDispatched = (productId: string) => dispatches.reduce((sum, d) => sum + (d.items.find((i) => i.productId === productId)?.qty ?? 0), 0)

  const [dispatchDate, setDispatchDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [transporter, setTransporter] = useState("")
  const [lrNumber, setLrNumber] = useState("")
  const [vehicleNumber, setVehicleNumber] = useState("")
  const [qtyByProduct, setQtyByProduct] = useState<Record<string, number>>({})

  useEffect(() => {
    if (!open) return
    setDispatchDate(format(new Date(), "yyyy-MM-dd"))
    setTransporter("")
    setLrNumber("")
    setVehicleNumber("")
    setQtyByProduct(Object.fromEntries(salesOrder.items.map((it) => [it.productId, Math.max(0, it.qty - alreadyDispatched(it.productId))])))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, salesOrder])

  function handleSubmit() {
    const items = salesOrder.items
      .map((it) => ({ productId: it.productId, description: it.description, qty: qtyByProduct[it.productId] ?? 0, unit: it.unit }))
      .filter((it) => it.qty > 0)
    if (items.length === 0 || !transporter.trim() || !lrNumber.trim() || !vehicleNumber.trim()) {
      toast.error("Fill transporter, LR/docket and vehicle number, and dispatch at least one item.")
      return
    }
    const totalOrdered = salesOrder.items.reduce((s, it) => s + it.qty, 0)
    const totalDispatchedSoFar = salesOrder.items.reduce((s, it) => s + alreadyDispatched(it.productId), 0)
    const totalThisDispatch = items.reduce((s, it) => s + it.qty, 0)
    const partial = totalDispatchedSoFar + totalThisDispatch < totalOrdered

    const dispatch = createDispatch({ salesOrderId: salesOrder.id, dispatchDate, transporter, lrNumber, vehicleNumber, items, partial })
    toast.success(`${partial ? "Partial dispatch" : "Dispatch"} ${dispatch.number} recorded`)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="full">
        <SheetHeaderTinted icon={Truck} title={`Create Dispatch — ${salesOrder.number}`} />
        <SheetBody className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label required>Dispatch Date</Label>
              <Input type="date" value={dispatchDate} onChange={(e) => setDispatchDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Transporter</Label>
              <Input value={transporter} onChange={(e) => setTransporter(e.target.value)} placeholder="e.g. VRL Logistics" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>LR / Docket No.</Label>
              <Input value={lrNumber} onChange={(e) => setLrNumber(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Vehicle No.</Label>
              <Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} />
            </div>
          </section>

          <SectionCard icon={Package} color="warning" title="Quantities to Dispatch (partial dispatch supported)">
            <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border">
              <table className="w-full text-sm">
                <thead className="bg-warning-soft/40 text-xs uppercase tracking-wide text-text-muted">
                  <tr>
                    <th className="px-3 py-2 text-left">Item</th>
                    <th className="px-3 py-2 text-right">Ordered</th>
                    <th className="px-3 py-2 text-right">Already Dispatched</th>
                    <th className="px-3 py-2 text-right">Dispatch Now</th>
                  </tr>
                </thead>
                <tbody className="bg-surface">
                  {salesOrder.items.map((it) => {
                    const dispatched = alreadyDispatched(it.productId)
                    const remaining = Math.max(0, it.qty - dispatched)
                    return (
                      <tr key={it.id} className="border-t border-border">
                        <td className="px-3 py-2">{it.description}</td>
                        <td className="px-3 py-2 text-right text-text-muted">{it.qty}</td>
                        <td className="px-3 py-2 text-right text-text-muted">{dispatched}</td>
                        <td className="px-3 py-2">
                          <Input
                            type="number"
                            min={0}
                            max={remaining}
                            className="h-8 text-right"
                            value={qtyByProduct[it.productId] ?? 0}
                            onChange={(e) => setQtyByProduct((p) => ({ ...p, [it.productId]: Math.min(remaining, Number(e.target.value) || 0) }))}
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </SheetBody>
        <SheetFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Record Dispatch</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
