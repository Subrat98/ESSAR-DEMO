import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { useAppStore } from "@/store"
import type { MaterialStatus, SalesOrder } from "@/types"

const NEXT_STATUS: Record<MaterialStatus, MaterialStatus[]> = {
  order_placed: ["under_process"],
  under_process: ["material_ready"],
  material_ready: ["dispatched"],
  dispatched: [],
}

const STATUS_LABELS: Record<MaterialStatus, string> = {
  order_placed: "Order Placed",
  under_process: "Under Process",
  material_ready: "Material Ready",
  dispatched: "Dispatched",
}

export function MaterialStatusDialog({ open, onOpenChange, salesOrder }: { open: boolean; onOpenChange: (open: boolean) => void; salesOrder: SalesOrder }) {
  const currentUserId = useAppStore((s) => s.currentUserId)
  const updateMaterialStatus = useAppStore((s) => s.updateMaterialStatus)
  const options = NEXT_STATUS[salesOrder.materialStatus]
  const [status, setStatus] = useState<MaterialStatus>(options[0])
  const [remarks, setRemarks] = useState("")

  function handleSubmit() {
    updateMaterialStatus(salesOrder.id, status, currentUserId ?? "system", remarks || undefined)
    toast.success(`Material status updated to "${STATUS_LABELS[status]}"`)
    setRemarks("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Material Status — {salesOrder.number}</DialogTitle>
        </DialogHeader>
        {options.length === 0 ? (
          <p className="text-sm text-text-muted">This order has already been dispatched. Use the Dispatch module to record further shipments.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>New Status</Label>
              <RadioGroup value={status} onValueChange={(v) => setStatus(v as MaterialStatus)} className="flex flex-col gap-2">
                {options.map((o) => (
                  <label key={o} className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value={o} /> {STATUS_LABELS[o]}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Remarks</Label>
              <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} placeholder="Optional note..." />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {options.length > 0 && <Button onClick={handleSubmit}>Update Status</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
