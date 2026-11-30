import { currentUser, school } from '@/lib/data/school'
import { formatDate, formatDateTime, ngn, todayIso } from '@/lib/format'
import type { GroupReceipt } from '@/lib/groups/types'
import type { Payment, StudentRecord } from '@/lib/types'

/*
 * Client-side file downloads (receipts and payment history).
 * jsPDF is imported on demand so it stays out of the page bundle until someone clicks Download.
 */

const ink: [number, number, number] = [32, 37, 32]
const muted: [number, number, number] = [85, 91, 86]
const brandGreen: [number, number, number] = [9, 85, 23]
const brandGreenLight: [number, number, number] = [232, 245, 236]

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const safeFilePart = (value: string) => value.replace(/[^\w-]+/g, '-')

function loadLogoImage(): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = '/apple-icon.png'
  })
}

async function newDocument(title: string, generatedBy = currentUser.name) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const width = doc.internal.pageSize.getWidth()

  doc.setFillColor(...brandGreen)
  doc.rect(0, 0, width, 8, 'F')

  const logo = await loadLogoImage()
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 48, 26, 52, 52)
      doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...ink)
      doc.text(school.fullName, 110, 50)
      doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(...muted)
      doc.text(title, 110, 68)
    } catch {
      doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...ink)
      doc.text(school.fullName, 48, 56)
      doc.setFont('helvetica', 'normal').setFontSize(12).setTextColor(...muted)
      doc.text(title, 48, 76)
    }
  } else {
    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...ink)
    doc.text(school.fullName, 48, 56)
    doc.setFont('helvetica', 'normal').setFontSize(12).setTextColor(...muted)
    doc.text(title, 48, 76)
  }

  doc.setDrawColor(229, 234, 230).line(48, 92, width - 48, 92)

  /** Label/value rows starting at `y`; returns the y after the last row. */
  const fields = (rows: [string, string][], y: number, x = 48) => {
    rows.forEach(([label, value], i) => {
      doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(...muted).text(label, x, y + i * 22)
      doc.setFont('helvetica', 'bold').setTextColor(...ink).text(value, x + 130, y + i * 22)
    })
    return y + rows.length * 22
  }

  const footer = () => {
    const height = doc.internal.pageSize.getHeight()
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...muted)
    doc.text(`Generated ${formatDate(todayIso())} by ${generatedBy}. This is a computer-generated document.`, 48, height - 32)
  }

  return { doc, autoTable, width, fields, footer }
}

const lastTableY = (doc: object) => (doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 0

type ReceiptBalance = { termFees: number; paidToDate: number; balance: number }

export async function downloadReceiptPdf(payment: Payment, student: Pick<StudentRecord, 'name' | 'admission'>, balance: ReceiptBalance, generatedBy?: string) {
  const { doc, width, fields, footer } = await newDocument('Payment Receipt', generatedBy)

  doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(...muted).text('Amount received', 48, 124)
  doc.setFont('helvetica', 'bold').setFontSize(26).setTextColor(...ink).text(ngn(payment.amount), 48, 154)
  doc.setFontSize(11).text(payment.receipt, width - 48, 124, { align: 'right' })
  doc.setFont('helvetica', 'normal').setTextColor(...muted).text(formatDate(payment.date), width - 48, 142, { align: 'right' })

  let y = fields(
    [
      ['Student', student.name],
      ['Admission number', student.admission],
      ['Class', payment.className],
      ['Session / term', `${payment.term}, ${payment.session}`],
      ['Payment method', payment.method],
      ['Reference', payment.reference || '-'],
      ['Recorded by', payment.recordedBy],
    ],
    196,
  )

  y += 18
  doc.setDrawColor(229, 234, 230).line(48, y, width - 48, y)
  doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...ink).text(`${payment.term} balance`, 48, y + 28)
  fields(
    [
      ['Term fees', ngn(balance.termFees)],
      ['Paid to date', ngn(balance.paidToDate)],
      ['Balance remaining', ngn(balance.balance)],
    ],
    y + 54,
  )

  footer()
  doc.save(`Receipt-${safeFilePart(payment.receipt)}.pdf`)
}

export async function downloadPaymentHistoryPdf(student: StudentRecord, payments: Payment[], from: string, to: string, generatedBy?: string) {
  const { doc, autoTable, fields, footer } = await newDocument('Payment History Statement', generatedBy)
  const total = payments.reduce((sum, p) => sum + p.amount, 0)

  const y = fields(
    [
      ['Student', student.name],
      ['Admission number', student.admission],
      ['Current class', student.className],
      ['Period', `${formatDate(from)} to ${formatDate(to)}`],
      ['Payments', `${payments.length} totalling ${ngn(total)}`],
    ],
    124,
  )

  autoTable(doc, {
    startY: y + 8,
    margin: { left: 48, right: 48 },
    head: [['Date', 'Receipt No.', 'Term', 'Method', 'Reference', 'Amount']],
    body: payments.map(p => [formatDate(p.date), p.receipt, `${p.term}, ${p.session}`, p.method, p.reference || '-', ngn(p.amount)]),
    foot: [['Total', '', '', '', '', ngn(total)]],
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 6, textColor: ink },
    headStyles: { fillColor: [240, 244, 242], textColor: muted, fontStyle: 'bold' },
    footStyles: { fillColor: brandGreenLight, textColor: brandGreen, fontStyle: 'bold' },
    columnStyles: { 5: { halign: 'right' } },
    didDrawPage: footer,
  })

  if (!payments.length) {
    doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(...muted).text('No payments in this period.', 48, lastTableY(doc) + 24)
  }

  doc.save(`Payment-history-${safeFilePart(student.admission)}-${from}-to-${to}.pdf`)
}

export async function downloadGroupReceiptPdf(receipt: GroupReceipt) {
  const { doc, autoTable, width, fields, footer } = await newDocument('Group Payment Receipt', receipt.recordedBy)

  doc.setFont('helvetica', 'normal').setFontSize(11).setTextColor(...muted).text('Total amount paid', 48, 124)
  doc.setFont('helvetica', 'bold').setFontSize(26).setTextColor(...ink).text(ngn(receipt.total), 48, 154)
  doc.setFontSize(11).text(receipt.reference, width - 48, 124, { align: 'right' })
  doc.setFont('helvetica', 'normal').setTextColor(...muted).text(formatDate(receipt.date), width - 48, 142, { align: 'right' })

  const y = fields(
    [
      ['Group', receipt.groupName],
      ['Payment date', formatDate(receipt.date)],
      ['Payment method', receipt.method],
      ['Reference number', receipt.reference],
      ...(receipt.transactionReference ? [['Bank reference', receipt.transactionReference] as [string, string]] : []),
      ['Session / term', `${receipt.term}, ${receipt.session}`],
    ],
    196,
  )

  autoTable(doc, {
    startY: y + 8,
    margin: { left: 48, right: 48 },
    head: [['Student', 'Class', 'Amount allocated', 'Balance before', 'Balance after']],
    body: receipt.allocations.map(a => [a.name, a.className ?? '-', ngn(a.amount), ngn(a.balanceBefore), ngn(a.balanceAfter)]),
    foot: [['Total amount paid', '', { content: ngn(receipt.total), styles: { halign: 'right' } }, '', '']],
    styles: { font: 'helvetica', fontSize: 10, cellPadding: 7, textColor: ink },
    headStyles: { fillColor: [240, 244, 242], textColor: muted, fontStyle: 'bold' },
    footStyles: { fillColor: brandGreenLight, textColor: brandGreen, fontStyle: 'bold' },
    columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
    didDrawPage: footer,
  })

  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...ink).text(`Recorded by: ${receipt.recordedBy}, ${formatDateTime(receipt.recordedAt)}`, 48, lastTableY(doc) + 28)
  doc.save(`Group-receipt-${safeFilePart(receipt.reference)}.pdf`)
}

const csvCell = (value: string | number) => {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function downloadPaymentHistoryCsv(student: StudentRecord, payments: Payment[], from: string, to: string) {
  const header = ['Receipt No.', 'Date', 'Session', 'Term', 'Class', 'Amount (NGN)', 'Method', 'Reference', 'Recorded By']
  const rows = payments.map(p => [p.receipt, p.date, p.session, p.term, p.className, p.amount, p.method, p.reference, p.recordedBy])
  const csv = [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n')
  // Leading BOM so Excel opens the file as UTF-8.
  saveBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), `Payment-history-${safeFilePart(student.admission)}-${from}-to-${to}.csv`)
}
