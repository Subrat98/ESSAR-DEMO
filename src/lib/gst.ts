import type { IndianState, LineItem, LineItemTotals } from "@/types"

/** Rounds to 2 decimals, avoiding floating point artefacts like 12.000000004. */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function lineItemAmount(item: LineItem): { taxable: number; discount: number } {
  const gross = item.qty * item.rate
  const discount = round2(gross * (item.discountPercent / 100))
  const taxable = round2(gross - discount)
  return { taxable, discount }
}

/**
 * Computes subtotal, discount, taxable value, CGST/SGST or IGST split and the
 * grand total (with round-off) for a set of line items, given the two parties'
 * states. Same state -> CGST+SGST; different state -> IGST.
 */
export function computeTotals(
  items: LineItem[],
  companyState: IndianState,
  customerState: IndianState,
): LineItemTotals {
  const taxType: LineItemTotals["taxType"] = companyState === customerState ? "CGST_SGST" : "IGST"

  let subtotal = 0
  let discountTotal = 0
  let taxableValue = 0
  let taxTotal = 0

  for (const item of items) {
    const gross = round2(item.qty * item.rate)
    const { taxable, discount } = lineItemAmount(item)
    const tax = round2(taxable * (item.gstPercent / 100))
    subtotal += gross
    discountTotal += discount
    taxableValue += taxable
    taxTotal += tax
  }

  subtotal = round2(subtotal)
  discountTotal = round2(discountTotal)
  taxableValue = round2(taxableValue)
  taxTotal = round2(taxTotal)

  const cgst = taxType === "CGST_SGST" ? round2(taxTotal / 2) : 0
  const sgst = taxType === "CGST_SGST" ? round2(taxTotal / 2) : 0
  const igst = taxType === "IGST" ? taxTotal : 0

  const preRoundTotal = round2(taxableValue + cgst + sgst + igst)
  const grandTotal = Math.round(preRoundTotal)
  const roundOff = round2(grandTotal - preRoundTotal)

  return { subtotal, discountTotal, taxableValue, cgst, sgst, igst, roundOff, grandTotal, taxType }
}
