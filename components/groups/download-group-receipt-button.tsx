'use client'

import { DownloadButton } from '@/components/shared/download-button'
import { downloadGroupReceiptPdf } from '@/lib/downloads'
import type { GroupReceipt } from '@/lib/groups/types'

export function DownloadGroupReceiptButton({ receipt }: { receipt: GroupReceipt }) {
  return <DownloadButton onDownload={() => downloadGroupReceiptPdf(receipt)}>Download Receipt</DownloadButton>
}
