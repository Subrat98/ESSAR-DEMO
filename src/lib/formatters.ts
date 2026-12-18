import { format, formatDistanceToNow } from "date-fns"

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const inrFormatterNoDecimals = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

/** `₹ 12,34,567.00` */
export function formatINR(amount: number, decimals = true): string {
  return (decimals ? inrFormatter : inrFormatterNoDecimals).format(amount)
}

/** `₹12.3L` / `₹1.2Cr` compact form used on KPI cards and chart axes. */
export function formatINRCompact(amount: number): string {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? "-" : ""
  if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)}Cr`
  if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(2)}L`
  if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)}K`
  return `${sign}₹${abs.toFixed(0)}`
}

export function formatDate(iso: string | Date, pattern = "dd MMM yyyy"): string {
  return format(new Date(iso), pattern)
}

export function formatDateTime(iso: string | Date): string {
  return format(new Date(iso), "dd MMM yyyy, hh:mm a")
}

export function relativeTime(iso: string | Date): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true })
}

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
]
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n]
  const t = Math.floor(n / 10)
  const o = n % 10
  return `${TENS[t]}${o ? " " + ONES[o] : ""}`
}

function threeDigitWords(n: number): string {
  const hundred = Math.floor(n / 100)
  const rest = n % 100
  const parts: string[] = []
  if (hundred) parts.push(`${ONES[hundred]} Hundred`)
  if (rest) parts.push(twoDigitWords(rest))
  return parts.join(" ")
}

/** Converts a rupee amount to words using the Indian lakh/crore numbering system. */
export function amountInWords(amount: number): string {
  const rupees = Math.floor(amount)
  const paise = Math.round((amount - rupees) * 100)

  if (rupees === 0 && paise === 0) return "Rupees Zero Only"

  const crore = Math.floor(rupees / 1_00_00_000)
  const lakh = Math.floor((rupees % 1_00_00_000) / 1_00_000)
  const thousand = Math.floor((rupees % 1_00_000) / 1_000)
  const hundredPart = rupees % 1_000

  const segments: string[] = []
  if (crore) segments.push(`${threeDigitWords(crore)} Crore`)
  if (lakh) segments.push(`${threeDigitWords(lakh)} Lakh`)
  if (thousand) segments.push(`${threeDigitWords(thousand)} Thousand`)
  if (hundredPart) segments.push(threeDigitWords(hundredPart))

  const rupeeWords = segments.length ? segments.join(" ") : "Zero"
  const paiseWords = paise ? ` and ${twoDigitWords(paise)} Paise` : ""
  return `Rupees ${rupeeWords}${paiseWords} Only`
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("")
}
