import { computeTotals } from "@/lib/gst"
import { formatINR } from "@/lib/formatters"
import type { IndianState, LineItem } from "@/types"

export function TotalsSummaryCard({ items, companyState, customerState }: { items: LineItem[]; companyState: IndianState; customerState: IndianState }) {
  const totals = computeTotals(items, companyState, customerState)
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-surface-muted p-4">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-text-muted">Totals Summary</p>
      <div className="flex flex-col gap-2 text-sm">
        <Row label="Subtotal" value={totals.subtotal} />
        <Row label="Discount" value={-totals.discountTotal} />
        <Row label="Taxable Value" value={totals.taxableValue} />
        {totals.taxType === "CGST_SGST" ? (
          <>
            <Row label="CGST" value={totals.cgst} />
            <Row label="SGST" value={totals.sgst} />
          </>
        ) : (
          <Row label="IGST" value={totals.igst} />
        )}
        <Row label="Round Off" value={totals.roundOff} />
        <div className="mt-1 flex items-center justify-between border-t border-border pt-2">
          <span className="text-sm font-semibold text-text">Grand Total</span>
          <span className="text-lg font-bold text-primary">{formatINR(totals.grandTotal, false)}</span>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-muted">{label}</span>
      <span className="font-medium text-text">{formatINR(value, false)}</span>
    </div>
  )
}
