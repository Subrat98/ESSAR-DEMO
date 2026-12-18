import { format } from "date-fns"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAppStore } from "@/store"
import type { Invoice } from "@/types"

export function CreditNoteDialog({ open, onOpenChange, invoice }: { open: boolean; onOpenChange: (open: boolean) => void; invoice: Invoice }) {
  const createCreditNote = useAppStore((s) => s.createCreditNote)
  const [amount, setAmount] = useState(0)
  const [reason, setReason] = useState("")

  function handleSubmit() {
    if (amount <= 0 || !reason.trim()) {
      toast.error("Enter an amount and reason for the credit note")
      return
    }
    const cn = createCreditNote({ invoiceId: invoice.id, date: format(new Date(), "yyyy-MM-dd"), reason, amount })
    toast.success(`Credit Note ${cn.number} issued`)
    setAmount(0)
    setReason("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Issue Credit Note — {invoice.number}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label required>Amount (₹)</Label>
            <Input type="number" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value) || 0)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label required>Reason</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="e.g. Rate correction, returned goods..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Issue Credit Note</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
