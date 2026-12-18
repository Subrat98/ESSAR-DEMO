import autoTable from "jspdf-autotable"
import jsPDF from "jspdf"
import * as XLSX from "xlsx"
import { formatDate, formatINR } from "./formatters"
import type { Address, CompanySettings } from "@/types"

export function exportToExcel(filename: string, sheetName: string, rows: Record<string, unknown>[]) {
  const worksheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31))
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}

export interface PdfTableExportOptions {
  title: string
  subtitle?: string
  columns: string[]
  rows: (string | number)[][]
  filename: string
}

export function exportTableToPDF({ title, subtitle, columns, rows, filename }: PdfTableExportOptions) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? "landscape" : "portrait" })
  doc.setFontSize(14)
  doc.setTextColor(11, 61, 145)
  doc.text(title, 14, 16)
  if (subtitle) {
    doc.setFontSize(10)
    doc.setTextColor(100, 116, 139)
    doc.text(subtitle, 14, 22)
  }
  autoTable(doc, {
    head: [columns],
    body: rows,
    startY: subtitle ? 28 : 22,
    headStyles: { fillColor: [11, 61, 145] },
    styles: { fontSize: 9 },
  })
  doc.save(`${filename}.pdf`)
}

export interface DocumentPdfOptions {
  company: CompanySettings
  docTypeLabel: string
  docNumber: string
  date: string
  extraMeta?: { label: string; value: string }[]
  billToLabel?: string
  billToName: string
  billToGstin?: string
  billToAddress?: Address
  items: { description: string; hsnCode: string; qty: number; unit: string; rate: number; amount: number }[]
  totalsRows: { label: string; value: number; emphasize?: boolean }[]
  amountInWords?: string
  footerNote?: string
  filename: string
}

/** Builds a clean, ESSAR-branded A4 document PDF (quotation, invoice, credit/debit note, PO). */
export function exportDocumentToPDF(opts: DocumentPdfOptions) {
  const doc = new jsPDF({ unit: "mm", format: "a4" })
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 14

  doc.setFontSize(15)
  doc.setTextColor(11, 61, 145)
  doc.text(opts.company.name, margin, 18)
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text(opts.company.tagline, margin, 23)
  doc.text(
    `${opts.company.address.line1}, ${opts.company.address.city}, ${opts.company.address.state} - ${opts.company.address.pincode}`,
    margin,
    27,
  )
  doc.text(`GSTIN: ${opts.company.gstin}  PAN: ${opts.company.pan}`, margin, 31)

  doc.setFontSize(13)
  doc.setTextColor(17, 17, 17)
  doc.text(opts.docTypeLabel.toUpperCase(), pageWidth - margin, 18, { align: "right" })
  doc.setFontSize(9)
  doc.setTextColor(11, 61, 145)
  doc.text(opts.docNumber, pageWidth - margin, 23, { align: "right" })
  doc.setTextColor(100, 116, 139)
  doc.text(`Date: ${formatDate(opts.date)}`, pageWidth - margin, 27, { align: "right" })
  ;(opts.extraMeta ?? []).forEach((m, i) => {
    doc.text(`${m.label}: ${m.value}`, pageWidth - margin, 31 + i * 4, { align: "right" })
  })

  doc.setDrawColor(11, 61, 145)
  doc.setLineWidth(0.5)
  doc.line(margin, 35, pageWidth - margin, 35)

  let y = 42
  doc.setFontSize(8)
  doc.setTextColor(136, 136, 136)
  doc.text((opts.billToLabel ?? "Bill To").toUpperCase(), margin, y)
  y += 4
  doc.setFontSize(10)
  doc.setTextColor(17, 17, 17)
  doc.text(opts.billToName, margin, y)
  y += 4
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  if (opts.billToGstin) {
    doc.text(`GSTIN: ${opts.billToGstin}`, margin, y)
    y += 4
  }
  if (opts.billToAddress) {
    doc.text(`${opts.billToAddress.line1}, ${opts.billToAddress.city}, ${opts.billToAddress.state} - ${opts.billToAddress.pincode}`, margin, y)
    y += 4
  }

  autoTable(doc, {
    startY: y + 3,
    head: [["#", "Description", "HSN", "Qty", "Unit", "Rate", "Amount"]],
    body: opts.items.map((it, i) => [
      String(i + 1),
      it.description,
      it.hsnCode,
      String(it.qty),
      it.unit,
      formatINR(it.rate, false),
      formatINR(it.amount, false),
    ]),
    headStyles: { fillColor: [11, 61, 145], fontSize: 8 },
    styles: { fontSize: 8 },
    margin: { left: margin, right: margin },
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let finalY = (doc as any).lastAutoTable.finalY + 6

  const totalsX = pageWidth - margin - 60
  for (const row of opts.totalsRows) {
    doc.setFontSize(row.emphasize ? 11 : 9)
    doc.setTextColor(row.emphasize ? 11 : 100, row.emphasize ? 61 : 116, row.emphasize ? 145 : 139)
    doc.text(row.label, totalsX, finalY)
    doc.text(formatINR(row.value, false), pageWidth - margin, finalY, { align: "right" })
    finalY += row.emphasize ? 6 : 5
  }

  if (opts.amountInWords) {
    finalY += 4
    doc.setFontSize(8)
    doc.setTextColor(100, 116, 139)
    doc.text(`Amount in words: ${opts.amountInWords}`, margin, finalY)
  }

  if (opts.footerNote) {
    finalY += 8
    doc.setFontSize(7)
    doc.setTextColor(136, 136, 136)
    const lines = doc.splitTextToSize(opts.footerNote, pageWidth - margin * 2)
    doc.text(lines, margin, finalY)
  }

  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text(`For ${opts.company.name}`, pageWidth - margin, 275, { align: "right" })
  doc.text("Authorised Signatory", pageWidth - margin, 285, { align: "right" })

  doc.save(`${opts.filename}.pdf`)
}
