import { Boxes, MapPin, Phone } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeaderTinted } from "@/components/ui/sheet"
import { SectionCard } from "@/components/SectionHeading"
import { INDIAN_STATES } from "@/types"
import type { IndianState, Vendor } from "@/types"
import { useAppStore } from "@/store"

const ITEM_CATEGORIES = ["Castings", "Machining", "Seal Faces", "Bearings", "Motors", "Raw Material", "Other"]

export function VendorForm({ open, onOpenChange, vendor }: { open: boolean; onOpenChange: (open: boolean) => void; vendor?: Vendor }) {
  const addVendor = useAppStore((s) => s.addVendor)
  const updateVendor = useAppStore((s) => s.updateVendor)

  const [name, setName] = useState("")
  const [gstin, setGstin] = useState("")
  const [line1, setLine1] = useState("")
  const [city, setCity] = useState("")
  const [state, setState] = useState<IndianState>("Maharashtra")
  const [pincode, setPincode] = useState("")
  const [contactName, setContactName] = useState("")
  const [contactPhone, setContactPhone] = useState("")
  const [contactEmail, setContactEmail] = useState("")
  const [paymentTermDays, setPaymentTermDays] = useState(30)
  const [itemsSupplied, setItemsSupplied] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    if (vendor) {
      setName(vendor.name)
      setGstin(vendor.gstin)
      setLine1(vendor.address.line1)
      setCity(vendor.address.city)
      setState(vendor.address.state)
      setPincode(vendor.address.pincode)
      setContactName(vendor.contactName)
      setContactPhone(vendor.contactPhone)
      setContactEmail(vendor.contactEmail)
      setPaymentTermDays(vendor.paymentTermDays)
      setItemsSupplied(vendor.itemsSupplied)
    } else {
      setName("")
      setGstin("")
      setLine1("")
      setCity("")
      setState("Maharashtra")
      setPincode("")
      setContactName("")
      setContactPhone("")
      setContactEmail("")
      setPaymentTermDays(30)
      setItemsSupplied([])
    }
  }, [open, vendor])

  function toggleItem(item: string) {
    setItemsSupplied((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]))
  }

  function handleSubmit() {
    if (!name.trim() || !gstin.trim()) {
      toast.error("Vendor name and GSTIN are required")
      return
    }
    const payload = {
      name,
      gstin: gstin.toUpperCase(),
      address: { line1, city, state, pincode },
      contactName,
      contactPhone,
      contactEmail,
      paymentTermDays,
      itemsSupplied,
    }
    if (vendor) updateVendor(vendor.id, payload)
    else addVendor(payload)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="full">
        <SheetHeaderTinted icon={Boxes} title={vendor ? "Edit Vendor" : "New Vendor"} />
        <SheetBody className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3 flex flex-col gap-1.5">
              <Label required>Vendor Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>GSTIN</Label>
              <Input value={gstin} onChange={(e) => setGstin(e.target.value)} maxLength={15} className="uppercase" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label required>Payment Terms (days)</Label>
              <Input type="number" value={paymentTermDays} onChange={(e) => setPaymentTermDays(Number(e.target.value) || 0)} />
            </div>
          </section>

          <SectionCard icon={MapPin} color="info" title="Address">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label required>Address</Label>
                <Input value={line1} onChange={(e) => setLine1(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <Label required>City</Label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label required>State</Label>
                  <Select value={state} onValueChange={(v) => setState(v as IndianState)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INDIAN_STATES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label required>Pincode</Label>
                  <Input value={pincode} onChange={(e) => setPincode(e.target.value)} maxLength={6} />
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard icon={Phone} color="success" title="Contact Person">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label required>Contact Name</Label>
                <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>Phone</Label>
                <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>Email</Label>
                <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </div>
            </div>
          </SectionCard>

          <SectionCard icon={Boxes} color="warning" title="Items Supplied">
            <div className="flex flex-wrap gap-2">
              {ITEM_CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem(item)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    itemsSupplied.includes(item) ? "border-primary bg-primary-soft text-primary" : "border-border text-text-muted hover:bg-surface-muted"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </SectionCard>
        </SheetBody>
        <SheetFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>{vendor ? "Save Changes" : "Create Vendor"}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
