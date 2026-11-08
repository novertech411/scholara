'use client'

import { DownloadButton } from '@/components/shared/download-button'
import { downloadReceiptPdf } from '@/lib/downloads'
import type { Payment, StudentRecord } from '@/lib/types'

type Props = { payment: Payment; student: Pick<StudentRecord, 'name' | 'admission'>; balance: { termFees: number; paidToDate: number; balance: number }; generatedBy?: string }

export function DownloadReceiptButton({ payment, student, balance, generatedBy }: Props) {
  return <DownloadButton onDownload={() => downloadReceiptPdf(payment, student, balance, generatedBy)}>Download Receipt</DownloadButton>
}
