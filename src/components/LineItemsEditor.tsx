import { Plus, Trash2 } from "lucide-react"
import { nanoid } from "nanoid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { round2 } from "@/lib/gst"
import { formatINR } from "@/lib/formatters"
import { useAppStore } from "@/store"
import type { LineItem } from "@/types"

export function lineItemTotal(item: LineItem): number {
  const gross = item.qty * item.rate
  const discount = round2(gross * (item.discountPercent / 100))
  return round2(gross - discount)
}

export function LineItemsEditor({ items, onChange }: { items: LineItem[]; onChange: (items: LineItem[]) => void }) {
  const products = useAppStore((s) => s.products)

  function update(id: string, patch: Partial<LineItem>) {
    onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }

  function addItem() {
    const p = products[0]
    onChange([
      ...items,
      {
        id: nanoid(8),
        productId: p?.id ?? "",
        description: p?.name ?? "",
        hsnCode: p?.hsnCode ?? "",
        qty: 1,
        unit: p?.unit ?? "Nos",
        rate: p?.defaultRate ?? 0,
        discountPercent: 0,
        gstPercent: p?.gstPercent ?? 18,
      },
    ])
  }

  function selectProduct(id: string, productId: string) {
    const p = products.find((pr) => pr.id === productId)
    if (!p) return
    update(id, { productId: p.id, description: p.name, hsnCode: p.hsnCode, unit: p.unit, rate: p.defaultRate, gstPercent: p.gstPercent })
  }

  return (
    <div className="rounded-[var(--radius-card)] border border-border">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-primary-soft/30">
            <tr className="text-left text-xs font-medium uppercase tracking-wide text-text-muted">
              <th className="min-w-[220px] px-3 py-2">Product</th>
              <th className="w-20 px-3 py-2">Qty</th>
              <th className="w-16 px-3 py-2">Unit</th>
              <th className="w-28 px-3 py-2">Rate</th>
              <th className="w-20 px-3 py-2">Disc %</th>
              <th className="w-20 px-3 py-2">GST %</th>
              <th className="w-28 px-3 py-2 text-right">Amount</th>
              <th className="w-10 px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-border">
                <td className="px-3 py-2">
                  <Select value={item.productId} onValueChange={(v) => selectProduct(item.id, v)}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-3 py-2">
                  <Input
                    type="number"
                    min={1}
                    className="h-9"
                    value={item.qty}
                    onChange={(e) => update(item.id, { qty: Number(e.target.value) || 0 })}
                  />
                </td>
                <td className="px-3 py-2 text-text-muted">{item.unit}</td>
                <td className="px-3 py-2">
                  <Input
                    type="number"
                    className="h-9"
                    value={item.rate}
                    onChange={(e) => update(item.id, { rate: Number(e.target.value) || 0 })}
                  />
                </td>
                <td className="px-3 py-2">
                  <Input
                    type="number"
                    className="h-9"
                    value={item.discountPercent}
                    onChange={(e) => update(item.id, { discountPercent: Number(e.target.value) || 0 })}
                  />
                </td>
                <td className="px-3 py-2 text-text-muted">{item.gstPercent}%</td>
                <td className="px-3 py-2 text-right font-medium">{formatINR(lineItemTotal(item), false)}</td>
                <td className="px-2 py-2">
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => onChange(items.filter((it) => it.id !== item.id))}>
                    <Trash2 className="h-4 w-4 text-danger" />
                  </Button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-sm text-text-muted">
                  No line items yet. Add one below.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border p-2">
        <Button type="button" variant="ghost" size="sm" onClick={addItem}>
          <Plus className="h-4 w-4" /> Add Item
        </Button>
      </div>
    </div>
  )
}
