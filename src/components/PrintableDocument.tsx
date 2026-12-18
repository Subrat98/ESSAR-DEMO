import { Droplets } from "lucide-react"
import type { ReactNode } from "react"
import { formatDate, formatINR } from "@/lib/formatters"
import { cn } from "@/lib/utils"
import { useAppStore } from "@/store"
import type { Address } from "@/types"

interface PrintableDocumentProps {
  docTypeLabel: string
  docNumber: string
  date: string
  extraMeta?: { label: string; value: string }[]
  billToLabel?: string
  billToName: string
  billToGstin?: string
  billToAddress?: Address
  children: ReactNode
  showBankDetails?: boolean
  footerNote?: string
}

export function PrintableDocument({
  docTypeLabel,
  docNumber,
  date,
  extraMeta = [],
  billToLabel = "Bill To",
  billToName,
  billToGstin,
  billToAddress,
  children,
  showBankDetails,
  footerNote,
}: PrintableDocumentProps) {
  const company = useAppStore((s) => s.company)

  return (
    <div className="print-page mx-auto w-full max-w-[210mm] overflow-hidden rounded-[var(--radius-card)] border border-border bg-white text-[#111] shadow-[var(--shadow-soft)] print:border-0 print:shadow-none">
      {/* Letterhead band — soft brand-tinted header */}
      <div className="relative flex items-stretch gap-8 overflow-hidden bg-primary-soft/60 px-10 py-7 print:bg-primary-soft/40">
        {/* faint watermark droplet, purely decorative */}
        <Droplets className="pointer-events-none absolute -right-6 -top-6 h-32 w-32 text-primary/[0.05]" />

        <div className="relative flex items-start gap-4">
          {company.logoDataUrl ? (
            <img src={company.logoDataUrl} alt={company.name} className="h-14 w-14 shrink-0 rounded-[12px] border border-primary/15 bg-white object-contain p-1.5 shadow-[0_2px_8px_-2px_rgba(220,38,38,0.25)]" />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-br from-primary to-[#b91c1c] text-white shadow-[0_4px_12px_-2px_rgba(220,38,38,0.4)]">
              <Droplets className="h-7 w-7" />
            </div>
          )}
          <div>
            <p className="text-2xl font-extrabold tracking-tight text-primary">{company.name}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">{company.tagline}</p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#555]">
              {company.address.line1}, {company.address.line2 ? `${company.address.line2}, ` : ""}
              {company.address.city}, {company.address.state} - {company.address.pincode}
            </p>
            <p className="text-xs text-[#555]">GSTIN: {company.gstin} · PAN: {company.pan}</p>
          </div>
        </div>

        <div className="relative ml-auto shrink-0 border-l border-primary/15 pl-8 text-right">
          <span className="inline-block rounded-full bg-primary px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-[0_2px_6px_-1px_rgba(220,38,38,0.4)]">
            {docTypeLabel}
          </span>
          <p className="mt-2.5 text-lg font-bold text-primary">{docNumber}</p>
          <p className="mt-1 text-xs text-[#555]">Date: {formatDate(date)}</p>
          {extraMeta.map((m) => (
            <p key={m.label} className="text-xs text-[#555]">
              {m.label}: {m.value}
            </p>
          ))}
        </div>
      </div>
      {/* accent divider — a crisp red rule with a short navy flourish at the end, not a muddy blend */}
      <div
        className="h-[3px] w-full print:h-[2px]"
        style={{ background: "linear-gradient(to right, var(--color-primary) 0%, var(--color-primary) 82%, var(--color-accent) 100%)" }}
      />

      <div className="p-10">
        <div className="rounded-[8px] border border-primary/15 bg-primary-soft/25 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-primary/70">{billToLabel}</p>
          <p className="mt-0.5 text-sm font-semibold text-[#111]">{billToName}</p>
          {billToGstin && <p className="text-xs text-[#555]">GSTIN: {billToGstin}</p>}
          {billToAddress && (
            <p className="text-xs text-[#555]">
              {billToAddress.line1}, {billToAddress.city}, {billToAddress.state} - {billToAddress.pincode}
            </p>
          )}
        </div>

        <div className="mt-5">{children}</div>

        {showBankDetails && (
          <div className="mt-6 rounded-[8px] border border-[#e5e5e5] bg-[#fafafa] p-3 text-xs text-[#555]">
            <p className="mb-1 font-semibold text-[#111]">Bank Details</p>
            <p>
              {company.bankName}, {company.bankBranch} · A/C No: {company.bankAccountNo} · IFSC: {company.bankIfsc}
            </p>
          </div>
        )}

        {footerNote && <p className="mt-4 text-[11px] leading-relaxed text-[#555]">{footerNote}</p>}

        <div className="mt-10 flex items-end justify-between border-t border-[#eee] pt-5 text-xs text-[#555]">
          <p>This is a system-generated document.</p>
          <div className="text-center">
            <p className="mb-8 font-medium text-[#111]">For {company.name}</p>
            <p>Authorised Signatory</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function PrintableItemsTable({ items }: { items: { description: string; hsnCode: string; qty: number; unit: string; rate: number; amount: number }[] }) {
  return (
    <table className="w-full overflow-hidden rounded-[8px] text-xs">
      <thead>
        <tr className="bg-primary-soft/50 text-left uppercase tracking-wide text-primary/80">
          <th className="rounded-l-[6px] py-2 pl-3 pr-2">#</th>
          <th className="py-2 pr-2">Description</th>
          <th className="py-2 pr-2">HSN</th>
          <th className="py-2 pr-2 text-right">Qty</th>
          <th className="py-2 pr-2">Unit</th>
          <th className="py-2 pr-2 text-right">Rate</th>
          <th className="rounded-r-[6px] py-2 pr-3 text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        {items.map((it, i) => (
          <tr key={i} className={cn("border-b border-[#eee]", i % 2 === 1 && "bg-[#fafbfd]")}>
            <td className="py-1.5 pl-3 pr-2">{i + 1}</td>
            <td className="py-1.5 pr-2">{it.description}</td>
            <td className="py-1.5 pr-2">{it.hsnCode}</td>
            <td className="py-1.5 pr-2 text-right">{it.qty}</td>
            <td className="py-1.5 pr-2">{it.unit}</td>
            <td className="py-1.5 pr-2 text-right">{formatINR(it.rate, false)}</td>
            <td className="py-1.5 pr-3 text-right font-medium">{formatINR(it.amount, false)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function PrintableTotalsRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between py-0.5 text-[#555]">
      <span>{label}</span>
      <span>{value.toLocaleString("en-IN")}</span>
    </div>
  )
}

/** Soft-tinted totals summary card, used under the items table on every printable document. */
export function PrintableTotalsBlock({ rows, grandTotal }: { rows: { label: string; value: number }[]; grandTotal: number }) {
  return (
    <div className="mt-4 flex justify-end">
      <div className="w-72 rounded-[8px] border border-primary/15 bg-primary-soft/25 p-4 text-xs">
        {rows.map((r) => (
          <PrintableTotalsRow key={r.label} label={r.label} value={r.value} />
        ))}
        <div className="mt-2 flex justify-between rounded-[6px] bg-primary px-3 py-2 text-sm font-bold text-white">
          <span>Grand Total</span>
          <span>{grandTotal.toLocaleString("en-IN")}</span>
        </div>
      </div>
    </div>
  )
}
