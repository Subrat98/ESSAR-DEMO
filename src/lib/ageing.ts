import { differenceInCalendarDays } from "date-fns"
import type { AgeingBucket } from "@/types"
import { round2 } from "./gst"

export function ageingBucketFor(daysOutstanding: number): AgeingBucket["label"] {
  if (daysOutstanding <= 30) return "0-30"
  if (daysOutstanding <= 60) return "31-60"
  if (daysOutstanding <= 90) return "61-90"
  return "90+"
}

export function daysOutstanding(invoiceDateISO: string, asOf: Date): number {
  return Math.max(0, differenceInCalendarDays(asOf, new Date(invoiceDateISO)))
}

export interface OutstandingLine {
  invoiceId: string
  customerId: string
  invoiceDate: string
  dueDate: string
  outstanding: number
}

export function bucketOutstanding(lines: OutstandingLine[], asOf: Date): AgeingBucket[] {
  const totals: Record<AgeingBucket["label"], number> = { "0-30": 0, "31-60": 0, "61-90": 0, "90+": 0 }
  for (const line of lines) {
    const bucket = ageingBucketFor(daysOutstanding(line.invoiceDate, asOf))
    totals[bucket] = round2(totals[bucket] + line.outstanding)
  }
  return (Object.keys(totals) as AgeingBucket["label"][]).map((label) => ({ label, amount: totals[label] }))
}

/** Actual days the invoice has been outstanding vs the customer's agreed credit days. */
export function creditDaysVariance(invoiceDateISO: string, creditDays: number, asOf: Date): number {
  return daysOutstanding(invoiceDateISO, asOf) - creditDays
}
