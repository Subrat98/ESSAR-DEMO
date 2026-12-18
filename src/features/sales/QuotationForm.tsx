import { addDays, format } from "date-fns"
import { FileText, ListChecks, ScrollText } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeaderTinted } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { LineItemsEditor } from "@/components/LineItemsEditor"
import { SectionCard, SectionTitle } from "@/components/SectionHeading"
import { TotalsSummaryCard } from "@/components/TotalsSummaryCard"
import { useAppStore } from "@/store"
import type { LineItem, Quotation } from "@/types"
import { useShallow } from "zustand/react/shallow"

const DEFAULT_TERMS = "Prices are ex-works Ambernath. Delivery 3-4 weeks from PO. Payment as per agreed credit terms."

export function QuotationForm({ open, onOpenChange, quotation }: { open: boolean; onOpenChange: (open: boolean) => void; quotation?: Quotation }) {
  const customers = useAppStore((s) => s.customers)
  const company = useAppStore((s) => s.company)
  const currentUser = useAppStore((s) => s.users.find((u) => u.id === s.currentUserId))
  const salesPeople = useAppStore(useShallow((s) => s.users.filter((u) => u.role === "sales_employee" || u.role === "sales_manager")))
  const createQuotation = useAppStore((s) => s.createQuotation)
  const updateQuotation = useAppStore((s) => s.updateQuotation)

  const [customerId, setCustomerId] = useState("")
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [validTill, setValidTill] = useState(format(addDays(new Date(), 30), "yyyy-MM-dd"))
  const [ownerEmployeeId, setOwnerEmployeeId] = useState("")
  const [terms, setTerms] = useState(DEFAULT_TERMS)
  const [items, setItems] = useState<LineItem[]>([])

  useEffect(() => {
    if (!open) return
    if (quotation) {
      setCustomerId(quotation.customerId)
      setDate(quotation.date)
      setValidTill(quotation.validTill)
      setOwnerEmployeeId(quotation.ownerEmployeeId)
      setTerms(quotation.terms)
      setItems(quotation.items)
    } else {
      setCustomerId(customers[0]?.id ?? "")
      setDate(format(new Date(), "yyyy-MM-dd"))
      setValidTill(format(addDays(new Date(), 30), "yyyy-MM-dd"))
      setOwnerEmployeeId(currentUser?.role === "sales_employee" ? currentUser.id : (salesPeople[0]?.id ?? ""))
      setTerms(DEFAULT_TERMS)
      setItems([])
    }
  }, [open, quotation, customers, salesPeople, currentUser])

  const customer = customers.find((c) => c.id === customerId)

  function handleSubmit() {
    if (!customerId || items.length === 0) {
      toast.error("Select a customer and add at least one line item.")
      return
    }
    if (quotation) {
      updateQuotation(quotation.id, { customerId, date, validTill, ownerEmployeeId, terms, items })
      toast.success("Quotation updated")
    } else {
      const q = createQuotation({ customerId, date, validTill, ownerEmployeeId, terms, items, contactPersonId: customer?.contacts[0]?.id })
      toast.success(`Quotation ${q.number} created`, { description: customer?.name })
    }
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="full">
        <SheetHeaderTinted icon={FileText} title={quotation ? `Edit Quotation ${quotation.number}` : "New Quotation"} />
        <SheetBody className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              <Label required>Quotation Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Valid Till</Label>
              <Input type="date" value={validTill} onChange={(e) => setValidTill(e.target.value)} />
            </div>
          </section>

          <section>
            <SectionTitle icon={ListChecks} color="primary">Line Items</SectionTitle>
            <div className="mt-3">
              <LineItemsEditor items={items} onChange={setItems} />
            </div>
          </section>

          {customer && items.length > 0 && (
            <TotalsSummaryCard items={items} companyState={company.state} customerState={customer.billingAddress.state} />
          )}

          <SectionCard icon={ScrollText} color="accent" title="Terms & Conditions">
            <Textarea value={terms} onChange={(e) => setTerms(e.target.value)} rows={3} className="bg-surface" />
          </SectionCard>
        </SheetBody>
        <SheetFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>{quotation ? "Save Changes" : "Create Quotation"}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
