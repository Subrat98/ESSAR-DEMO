import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { INDIAN_STATES } from "@/types"
import type { Customer } from "@/types"
import { useAppStore } from "@/store"
import { useShallow } from "zustand/react/shallow"

const schema = z.object({
  name: z.string().min(2, "Customer name is required"),
  industry: z.string().min(1, "Industry is required"),
  gstin: z.string().min(15, "GSTIN must be 15 characters").max(15),
  pan: z.string().min(10, "PAN must be 10 characters").max(10),
  billingLine1: z.string().min(1, "Address is required"),
  billingCity: z.string().min(1, "City is required"),
  billingState: z.enum(INDIAN_STATES),
  billingPincode: z.string().min(6, "Pincode must be 6 digits").max(6),
  contactName: z.string().min(1, "Contact name is required"),
  contactPhone: z.string().min(10, "Phone must be 10 digits"),
  contactEmail: z.string().email("Enter a valid email"),
  creditDays: z.number().min(0),
  creditLimit: z.number().min(0),
  assignedEmployeeId: z.string().min(1, "Assign a sales employee"),
})

type FormValues = z.infer<typeof schema>

export function CustomerForm({ open, onOpenChange, customer }: { open: boolean; onOpenChange: (open: boolean) => void; customer?: Customer }) {
  const addCustomer = useAppStore((s) => s.addCustomer)
  const updateCustomer = useAppStore((s) => s.updateCustomer)
  const salesEmployees = useAppStore(useShallow((s) => s.users.filter((u) => u.role === "sales_employee" || u.role === "sales_manager")))

  const { register, handleSubmit, reset, watch, setValue, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      industry: "",
      gstin: "",
      pan: "",
      billingLine1: "",
      billingCity: "",
      billingState: "Maharashtra",
      billingPincode: "",
      contactName: "",
      contactPhone: "",
      contactEmail: "",
      creditDays: 30,
      creditLimit: 500000,
      assignedEmployeeId: "",
    },
  })

  useEffect(() => {
    if (!open) return
    if (customer) {
      reset({
        name: customer.name,
        industry: customer.industry,
        gstin: customer.gstin,
        pan: customer.pan,
        billingLine1: customer.billingAddress.line1,
        billingCity: customer.billingAddress.city,
        billingState: customer.billingAddress.state,
        billingPincode: customer.billingAddress.pincode,
        contactName: customer.contacts[0]?.name ?? "",
        contactPhone: customer.contacts[0]?.phone ?? "",
        contactEmail: customer.contacts[0]?.email ?? "",
        creditDays: customer.creditDays,
        creditLimit: customer.creditLimit,
        assignedEmployeeId: customer.assignedEmployeeId,
      })
    } else {
      reset({
        name: "",
        industry: "",
        gstin: "",
        pan: "",
        billingLine1: "",
        billingCity: "",
        billingState: "Maharashtra",
        billingPincode: "",
        contactName: "",
        contactPhone: "",
        contactEmail: "",
        creditDays: 30,
        creditLimit: 500000,
        assignedEmployeeId: salesEmployees[0]?.id ?? "",
      })
    }
  }, [open, customer, reset, salesEmployees])

  function onSubmit(values: FormValues) {
    const address = { line1: values.billingLine1, city: values.billingCity, state: values.billingState, pincode: values.billingPincode }
    const payload = {
      name: values.name,
      industry: values.industry,
      gstin: values.gstin.toUpperCase(),
      pan: values.pan.toUpperCase(),
      billingAddress: address,
      shippingAddress: address,
      contacts: [{ id: customer?.contacts[0]?.id ?? "c1", name: values.contactName, phone: values.contactPhone, email: values.contactEmail }],
      creditDays: values.creditDays,
      creditLimit: values.creditLimit,
      assignedEmployeeId: values.assignedEmployeeId,
    }
    if (customer) updateCustomer(customer.id, payload)
    else addCustomer(payload)
    onOpenChange(false)
  }

  const billingState = watch("billingState")
  const assignedEmployeeId = watch("assignedEmployeeId")

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{customer ? "Edit Customer" : "New Customer"}</SheetTitle>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-6">
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <Label required>Customer Name</Label>
                <Input {...register("name")} placeholder="e.g. Krishna Sugar Mills Ltd" />
                {formState.errors.name && <p className="text-xs text-danger">{formState.errors.name.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>Industry</Label>
                <Input {...register("industry")} placeholder="Sugar, Chemical, Pharma…" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>Assigned Sales Employee</Label>
                <Select value={assignedEmployeeId} onValueChange={(v) => setValue("assignedEmployeeId", v, { shouldValidate: true })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {salesEmployees.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>GSTIN</Label>
                <Input {...register("gstin")} maxLength={15} className="uppercase" />
                {formState.errors.gstin && <p className="text-xs text-danger">{formState.errors.gstin.message}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label required>PAN</Label>
                <Input {...register("pan")} maxLength={10} className="uppercase" />
              </div>
            </section>

            <section className="rounded-[var(--radius-card)] border border-border p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-muted">Billing Address</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <Label required>Address</Label>
                  <Input {...register("billingLine1")} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label required>City</Label>
                  <Input {...register("billingCity")} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label required>State</Label>
                  <Select value={billingState} onValueChange={(v) => setValue("billingState", v as FormValues["billingState"], { shouldValidate: true })}>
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
                  <Input {...register("billingPincode")} maxLength={6} />
                </div>
              </div>
              <p className="mt-2 text-xs text-text-muted">
                Same state as ESSAR (Maharashtra) applies CGST+SGST; any other state applies IGST.
              </p>
            </section>

            <section className="rounded-[var(--radius-card)] border border-border p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-muted">Contact Person</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label required>Name</Label>
                  <Input {...register("contactName")} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label required>Phone</Label>
                  <Input {...register("contactPhone")} />
                </div>
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <Label required>Email</Label>
                  <Input {...register("contactEmail")} type="email" />
                </div>
              </div>
            </section>

            <section className="rounded-[var(--radius-card)] border border-border p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-muted">Credit Terms</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label required>Credit Days</Label>
                  <Input {...register("creditDays", { valueAsNumber: true })} type="number" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label required>Credit Limit (₹)</Label>
                  <Input {...register("creditLimit", { valueAsNumber: true })} type="number" />
                </div>
              </div>
            </section>
          </SheetBody>
          <SheetFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{customer ? "Save Changes" : "Create Customer"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
