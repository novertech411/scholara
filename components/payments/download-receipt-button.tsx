'use client'

import { DownloadButton } from '@/components/shared/download-button'
import { downloadReceiptPdf } from '@/lib/downloads'
import type { Payment, StudentRecord } from '@/lib/types'

type Props = { payment: Payment; student: StudentRecord; balance: { termFees: number; paidToDate: number; balance: number } }

export function DownloadReceiptButton({ payment, student, balance }: Props) {
  return <DownloadButton onDownload={() => downloadReceiptPdf(payment, student, balance)}>Download Receipt</DownloadButton>
}
