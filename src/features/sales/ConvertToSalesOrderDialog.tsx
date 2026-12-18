import { format } from "date-fns"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileUpload } from "@/components/FileUpload"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAppStore } from "@/store"
import type { Quotation, UploadedFile } from "@/types"

export function ConvertToSalesOrderDialog({ open, onOpenChange, quotation }: { open: boolean; onOpenChange: (open: boolean) => void; quotation: Quotation }) {
  const navigate = useNavigate()
  const convertQuotationToSalesOrder = useAppStore((s) => s.convertQuotationToSalesOrder)
  const [poNumber, setPoNumber] = useState("")
  const [poDate, setPoDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [expectedDelivery, setExpectedDelivery] = useState(format(new Date(Date.now() + 25 * 86400000), "yyyy-MM-dd"))
  const [file, setFile] = useState<UploadedFile | undefined>()

  function handleConvert() {
    if (!poNumber.trim()) {
      toast.error("Enter the customer PO number")
      return
    }
    const so = convertQuotationToSalesOrder(quotation.id, {
      customerPoNumber: poNumber,
      customerPoDate: poDate,
      expectedDeliveryDate: expectedDelivery,
      customerPoFile: file,
    })
    toast.success(`Sales Order ${so.number} generated`, { description: "Traceable from the SO 360° page.", action: { label: "View", onClick: () => navigate(`/sales-orders/${so.id}`) } })
    onOpenChange(false)
    navigate(`/sales-orders/${so.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Convert to Sales Order</DialogTitle>
          <DialogDescription>Upload the customer's Purchase Order to generate a unique Sales Order Number.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label required>Customer PO Number</Label>
            <Input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} placeholder="e.g. KSM/PO/2026/0045" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label required>PO Date</Label>
              <Input type="date" value={poDate} onChange={(e) => setPoDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Expected Delivery</Label>
              <Input type="date" value={expectedDelivery} onChange={(e) => setExpectedDelivery(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Customer PO Document</Label>
            <FileUpload value={file} onChange={setFile} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConvert}>Generate Sales Order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
