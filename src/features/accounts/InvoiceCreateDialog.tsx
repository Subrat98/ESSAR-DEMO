import { format } from "date-fns"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAppStore } from "@/store"
import type { InvoiceType, SalesOrder } from "@/types"
import { useShallow } from "zustand/react/shallow"

export function InvoiceCreateDialog({ open, onOpenChange, salesOrder }: { open: boolean; onOpenChange: (open: boolean) => void; salesOrder: SalesOrder }) {
  const navigate = useNavigate()
  const dispatches = useAppStore(useShallow((s) => s.dispatches.filter((d) => d.salesOrderId === salesOrder.id)))
  const createInvoice = useAppStore((s) => s.createInvoice)

  const [type, setType] = useState<InvoiceType>("proforma")
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [dispatchId, setDispatchId] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (!open) return
    setType("proforma")
    setDate(format(new Date(), "yyyy-MM-dd"))
    setDispatchId(dispatches[0]?.id)
  }, [open, dispatches])

  function handleSubmit() {
    const invoice = createInvoice({ salesOrderId: salesOrder.id, type, date, dispatchId: type === "tax" ? dispatchId : undefined })
    toast.success(`${type === "proforma" ? "Proforma" : "Tax"} Invoice ${invoice.number} generated`, {
      action: { label: "View", onClick: () => navigate(`/accounts/invoices/${invoice.id}`) },
    })
    onOpenChange(false)
    navigate(`/accounts/invoices/${invoice.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate Invoice — {salesOrder.number}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Invoice Type</Label>
            <RadioGroup value={type} onValueChange={(v) => setType(v as InvoiceType)} className="flex gap-4">
              <label className="flex items-center gap-2 text-sm">
                <RadioGroupItem value="proforma" /> Proforma Invoice
              </label>
              <label className="flex items-center gap-2 text-sm">
                <RadioGroupItem value="tax" /> Tax Invoice
              </label>
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label required>Invoice Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {type === "tax" && (
            <div className="flex flex-col gap-1.5">
              <Label>Against Dispatch</Label>
              {dispatches.length === 0 ? (
                <p className="text-xs text-text-muted">No dispatch recorded yet — the Tax Invoice will reference the Sales Order directly.</p>
              ) : (
                <Select value={dispatchId} onValueChange={setDispatchId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {dispatches.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.number} ({format(new Date(d.dispatchDate), "dd MMM yyyy")})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Generate Invoice</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
