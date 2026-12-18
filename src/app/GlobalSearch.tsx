import { Box, Package, Receipt, Truck, Users } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { useAppStore } from "@/store"

export function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const salesOrders = useAppStore((s) => s.salesOrders)
  const invoices = useAppStore((s) => s.invoices)
  const customers = useAppStore((s) => s.customers)
  const vendors = useAppStore((s) => s.vendors)
  const products = useAppStore((s) => s.products)
  const [query, setQuery] = useState("")

  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (s: string) => !q || s.toLowerCase().includes(q)
    return {
      salesOrders: salesOrders.filter((so) => match(so.number) || match(so.customerPoNumber)).slice(0, 6),
      invoices: invoices.filter((i) => match(i.number)).slice(0, 6),
      customers: customers.filter((c) => match(c.name)).slice(0, 6),
      vendors: vendors.filter((v) => match(v.name)).slice(0, 6),
      products: products.filter((p) => match(p.name)).slice(0, 6),
    }
  }, [query, salesOrders, invoices, customers, vendors, products])

  function go(href: string) {
    onOpenChange(false)
    navigate(href)
  }

  const nothing = Object.values(results).every((list) => list.length === 0)

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search Sales Orders, invoices, customers, vendors, products…" value={query} onValueChange={setQuery} />
      <CommandList>
        {nothing && <CommandEmpty>No results found.</CommandEmpty>}
        {results.salesOrders.length > 0 && (
          <CommandGroup heading="Sales Orders">
            {results.salesOrders.map((so) => (
              <CommandItem key={so.id} onSelect={() => go(`/sales-orders/${so.id}`)}>
                <Box className="h-4 w-4 text-primary" />
                {so.number}
                <span className="ml-auto text-xs text-text-muted">{so.customerPoNumber}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {results.invoices.length > 0 && (
          <CommandGroup heading="Invoices">
            {results.invoices.map((inv) => (
              <CommandItem key={inv.id} onSelect={() => go(`/accounts/invoices/${inv.id}`)}>
                <Receipt className="h-4 w-4 text-primary" />
                {inv.number}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {results.customers.length > 0 && (
          <CommandGroup heading="Customers">
            {results.customers.map((c) => (
              <CommandItem key={c.id} onSelect={() => go(`/customers/${c.id}`)}>
                <Users className="h-4 w-4 text-primary" />
                {c.name}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {results.vendors.length > 0 && (
          <CommandGroup heading="Vendors">
            {results.vendors.map((v) => (
              <CommandItem key={v.id} onSelect={() => go(`/purchase/vendors`)}>
                <Truck className="h-4 w-4 text-primary" />
                {v.name}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {results.products.length > 0 && (
          <CommandGroup heading="Products">
            {results.products.map((p) => (
              <CommandItem key={p.id} onSelect={() => go(`/settings/products`)}>
                <Package className="h-4 w-4 text-primary" />
                {p.name}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
