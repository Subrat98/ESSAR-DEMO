import { format } from "date-fns"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { useAppStore } from "@/store"
import type { DebitNote, PurchaseOrder } from "@/types"

const REASONS: { value: DebitNote["reason"]; label: string }[] = [
  { value: "rate_difference", label: "Rate Difference" },
  { value: "rejected_material", label: "Rejected Material" },
  { value: "short_supply", label: "Short Supply" },
]

export function DebitNoteDialog({ open, onOpenChange, purchaseOrder }: { open: boolean; onOpenChange: (open: boolean) => void; purchaseOrder: PurchaseOrder }) {
  const createDebitNote = useAppStore((s) => s.createDebitNote)
  const [reason, setReason] = useState<DebitNote["reason"]>("rate_difference")
  const [amount, setAmount] = useState(0)
  const [remarks, setRemarks] = useState("")

  function handleSubmit() {
    if (amount <= 0) {
      toast.error("Enter a debit note amount")
      return
    }
    const dn = createDebitNote({
      vendorId: purchaseOrder.vendorId,
      purchaseOrderId: purchaseOrder.id,
      date: format(new Date(), "yyyy-MM-dd"),
      reason,
      amount,
      remarks,
    })
    toast.success(`Debit Note ${dn.number} raised`)
    setAmount(0)
    setRemarks("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Raise Debit Note — {purchaseOrder.number}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Reason</Label>
            <RadioGroup value={reason} onValueChange={(v) => setReason(v as DebitNote["reason"])} className="flex flex-col gap-2">
              {REASONS.map((r) => (
                <label key={r.value} className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value={r.value} /> {r.label}
                </label>
              ))}
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label required>Amount (₹)</Label>
            <Input type="number" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value) || 0)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Remarks</Label>
            <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Raise Debit Note</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
