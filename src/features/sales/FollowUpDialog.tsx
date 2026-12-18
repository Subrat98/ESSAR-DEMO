import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { useAppStore } from "@/store"
import type { FollowUpType } from "@/types"

export function FollowUpDialog({ open, onOpenChange, customerId }: { open: boolean; onOpenChange: (open: boolean) => void; customerId: string }) {
  const addFollowUp = useAppStore((s) => s.addFollowUp)
  const currentUserId = useAppStore((s) => s.currentUserId)
  const customer = useAppStore((s) => s.customers.find((c) => c.id === customerId))
  const [type, setType] = useState<FollowUpType>("call")
  const [notes, setNotes] = useState("")
  const [nextDate, setNextDate] = useState("")

  function submit() {
    if (!notes.trim() || !currentUserId) return
    addFollowUp({
      customerId,
      employeeId: customer?.assignedEmployeeId ?? currentUserId,
      type,
      notes,
      date: new Date().toISOString().slice(0, 10),
      nextFollowUpDate: nextDate || undefined,
    })
    setNotes("")
    setNextDate("")
    setType("call")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log Follow-up</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Type</Label>
            <RadioGroup value={type} onValueChange={(v) => setType(v as FollowUpType)} className="flex gap-4">
              {(["call", "visit", "email"] as FollowUpType[]).map((t) => (
                <label key={t} className="flex items-center gap-2 text-sm capitalize">
                  <RadioGroupItem value={t} /> {t}
                </label>
              ))}
            </RadioGroup>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label required>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="What was discussed?" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Next Follow-up Date (optional)</Label>
            <Input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit}>Save Follow-up</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
