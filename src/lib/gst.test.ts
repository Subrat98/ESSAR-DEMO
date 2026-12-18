import { describe, expect, it } from "vitest"
import { computeTotals, lineItemAmount, round2 } from "./gst"
import type { LineItem } from "@/types"

function item(overrides: Partial<LineItem> = {}): LineItem {
  return {
    id: "li-1",
    productId: "p-1",
    description: "Test Item",
    hsnCode: "8484",
    qty: 10,
    unit: "Nos",
    rate: 1000,
    discountPercent: 0,
    gstPercent: 18,
    ...overrides,
  }
}

describe("round2", () => {
  it("rounds away floating point artefacts", () => {
    expect(round2(12.000000004)).toBe(12)
    expect(round2(10.005)).toBeCloseTo(10.01, 2)
  })
})

describe("lineItemAmount", () => {
  it("computes taxable value after a percentage discount", () => {
    const { taxable, discount } = lineItemAmount(item({ qty: 10, rate: 1000, discountPercent: 10 }))
    expect(discount).toBe(1000)
    expect(taxable).toBe(9000)
  })
})

describe("computeTotals", () => {
  it("splits into CGST + SGST when company and customer share a state", () => {
    const totals = computeTotals([item({ qty: 10, rate: 1000, gstPercent: 18 })], "Maharashtra", "Maharashtra")
    expect(totals.taxType).toBe("CGST_SGST")
    expect(totals.subtotal).toBe(10000)
    expect(totals.cgst).toBe(900)
    expect(totals.sgst).toBe(900)
    expect(totals.igst).toBe(0)
    expect(totals.grandTotal).toBe(11800)
  })

  it("charges IGST when company and customer are in different states", () => {
    const totals = computeTotals([item({ qty: 10, rate: 1000, gstPercent: 18 })], "Maharashtra", "Gujarat")
    expect(totals.taxType).toBe("IGST")
    expect(totals.cgst).toBe(0)
    expect(totals.sgst).toBe(0)
    expect(totals.igst).toBe(1800)
    expect(totals.grandTotal).toBe(11800)
  })

  it("applies discount before computing tax", () => {
    const totals = computeTotals([item({ qty: 10, rate: 1000, discountPercent: 10, gstPercent: 18 })], "Maharashtra", "Maharashtra")
    expect(totals.discountTotal).toBe(1000)
    expect(totals.taxableValue).toBe(9000)
    expect(totals.cgst).toBe(810)
    expect(totals.sgst).toBe(810)
    expect(totals.grandTotal).toBe(10620)
  })

  it("sums multiple line items and rounds the grand total with a round-off entry", () => {
    const totals = computeTotals(
      [item({ qty: 3, rate: 333.33, gstPercent: 18 }), item({ id: "li-2", qty: 1, rate: 100, gstPercent: 18 })],
      "Maharashtra",
      "Maharashtra",
    )
    const preRound = totals.taxableValue + totals.cgst + totals.sgst
    expect(totals.grandTotal).toBe(Math.round(preRound))
    expect(round2(totals.grandTotal - totals.roundOff)).toBeCloseTo(preRound, 2)
  })
})
