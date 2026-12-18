import type { ReactNode } from "react"
import { formatDate, formatINR } from "@/lib/formatters"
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
    <div className="print-page mx-auto w-full max-w-[210mm] rounded-[var(--radius-card)] border border-border bg-white p-10 text-[#111] shadow-[var(--shadow-soft)] print:border-0 print:shadow-none">
      <div className="flex items-start justify-between border-b-2 border-primary pb-4">
        <div>
          <p className="text-xl font-bold text-primary">{company.name}</p>
          <p className="text-xs text-[#555]">{company.tagline}</p>
          <p className="mt-2 text-xs text-[#555]">
            {company.address.line1}, {company.address.line2 ? `${company.address.line2}, ` : ""}
            {company.address.city}, {company.address.state} - {company.address.pincode}
          </p>
          <p className="text-xs text-[#555]">GSTIN: {company.gstin} · PAN: {company.pan}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold uppercase tracking-wide text-[#111]">{docTypeLabel}</p>
          <p className="mt-1 text-sm font-semibold text-primary">{docNumber}</p>
          <p className="text-xs text-[#555]">Date: {formatDate(date)}</p>
          {extraMeta.map((m) => (
            <p key={m.label} className="text-xs text-[#555]">
              {m.label}: {m.value}
            </p>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-[8px] border border-[#ddd] p-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#888]">{billToLabel}</p>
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
        <div className="mt-6 rounded-[8px] border border-[#ddd] p-3 text-xs text-[#555]">
          <p className="mb-1 font-semibold text-[#111]">Bank Details</p>
          <p>
            {company.bankName}, {company.bankBranch} · A/C No: {company.bankAccountNo} · IFSC: {company.bankIfsc}
          </p>
        </div>
      )}

      {footerNote && <p className="mt-4 text-[11px] leading-relaxed text-[#555]">{footerNote}</p>}

      <div className="mt-10 flex items-end justify-between text-xs text-[#555]">
        <p>This is a system-generated document.</p>
        <div className="text-center">
          <p className="mb-8 font-medium text-[#111]">For {company.name}</p>
          <p>Authorised Signatory</p>
        </div>
      </div>
    </div>
  )
}

export function PrintableItemsTable({ items }: { items: { description: string; hsnCode: string; qty: number; unit: string; rate: number; amount: number }[] }) {
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b-2 border-[#111] text-left uppercase tracking-wide text-[#555]">
          <th className="py-1.5 pr-2">#</th>
          <th className="py-1.5 pr-2">Description</th>
          <th className="py-1.5 pr-2">HSN</th>
          <th className="py-1.5 pr-2 text-right">Qty</th>
          <th className="py-1.5 pr-2">Unit</th>
          <th className="py-1.5 pr-2 text-right">Rate</th>
          <th className="py-1.5 text-right">Amount</th>
        </tr>
      </thead>
      <tbody>
        {items.map((it, i) => (
          <tr key={i} className="border-b border-[#eee]">
            <td className="py-1.5 pr-2">{i + 1}</td>
            <td className="py-1.5 pr-2">{it.description}</td>
            <td className="py-1.5 pr-2">{it.hsnCode}</td>
            <td className="py-1.5 pr-2 text-right">{it.qty}</td>
            <td className="py-1.5 pr-2">{it.unit}</td>
            <td className="py-1.5 pr-2 text-right">{formatINR(it.rate, false)}</td>
            <td className="py-1.5 text-right font-medium">{formatINR(it.amount, false)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
