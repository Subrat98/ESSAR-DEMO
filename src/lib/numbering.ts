import type { NumberingSeries } from "@/types"

/** Indian financial year runs April (month index 3) to March. Returns e.g. "2026-27". */
export function getFinancialYear(date: Date): string {
  const year = date.getFullYear()
  const month = date.getMonth()
  const startYear = month >= 3 ? year : year - 1
  const endYearShort = (startYear + 1) % 100
  return `${startYear}-${String(endYearShort).padStart(2, "0")}`
}

export const NUMBERING_PREFIXES: Record<NumberingSeries["key"], string> = {
  quotation: "QT",
  sales_order: "SO",
  purchase_order: "PO",
  proforma_invoice: "PI",
  tax_invoice: "TI",
  credit_note: "CN",
  debit_note: "DN",
  receipt: "RC",
  dispatch: "DC",
}

export const NUMBERING_LABELS: Record<NumberingSeries["key"], string> = {
  quotation: "Quotation",
  sales_order: "Sales Order",
  purchase_order: "Purchase Order",
  proforma_invoice: "Proforma Invoice",
  tax_invoice: "Tax Invoice",
  credit_note: "Credit Note",
  debit_note: "Debit Note",
  receipt: "Payment Receipt",
  dispatch: "Dispatch / Delivery Challan",
}

export function formatDocNumber(companyPrefix: string, docPrefix: string, fy: string, seq: number): string {
  return `${companyPrefix}/${docPrefix}/${fy}/${String(seq).padStart(4, "0")}`
}

/**
 * Sequence state keyed by `${seriesKey}:${financialYear}` so numbering restarts
 * each financial year while staying sequential and unique within it.
 */
export type NumberingState = Record<string, number>

export function nextDocNumber(
  state: NumberingState,
  seriesKey: NumberingSeries["key"],
  date: Date,
  companyPrefix: string,
  customPrefixes?: Partial<Record<NumberingSeries["key"], string>>,
): { number: string; nextState: NumberingState } {
  const fy = getFinancialYear(date)
  const stateKey = `${seriesKey}:${fy}`
  const seq = (state[stateKey] ?? 0) + 1
  const docPrefix = customPrefixes?.[seriesKey] ?? NUMBERING_PREFIXES[seriesKey]
  const number = formatDocNumber(companyPrefix, docPrefix, fy, seq)
  return { number, nextState: { ...state, [stateKey]: seq } }
}
