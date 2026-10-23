'use client'

import { useMemo, useState } from 'react'
import { DownloadButton } from '@/components/shared/download-button'
import { sessionDateRanges } from '@/lib/data/school'
import { downloadPaymentHistoryCsv, downloadPaymentHistoryPdf } from '@/lib/downloads'
import { formatDate, naira, todayIso } from '@/lib/format'
import type { Payment, StudentRecord } from '@/lib/types'

type Props = {
  student: StudentRecord
  /** Every payment for the student, newest first. */
  payments: Payment[]
  session: string
}

/** Date-range picker + PDF/CSV download of a student's full payment history. */
export function PaymentHistoryExport({ student, payments, session }: Props) {
  const earliest = payments.at(-1)?.date ?? todayIso()
  const [from, setFrom] = useState(earliest)
  const [to, setTo] = useState(todayIso)

  const presets = [
    { label: 'All time', from: earliest, to: todayIso() },
    ...(sessionDateRanges[session] ? [{ label: session, ...sessionDateRanges[session] }] : []),
  ]

  const invalid = Boolean(from && to && from > to)
  const inRange = useMemo(() => (invalid ? [] : payments.filter(p => (!from || p.date >= from) && (!to || p.date <= to))), [payments, from, to, invalid])
  const total = inRange.reduce((sum, p) => sum + p.amount, 0)
  const canDownload = !invalid && Boolean(from && to) && inRange.length > 0

  return (
    <section className="card history-export" aria-labelledby="history-export-title">
      <div className="card-heading">
        <div>
          <h3 id="history-export-title">Download payment history</h3>
          <p>All terms and sessions for {student.name}, filtered by payment date.</p>
        </div>
      </div>

      <div className="export-presets" role="group" aria-label="Quick ranges">
        {presets.map(preset => {
          const active = preset.from === from && preset.to === to
          return (
            <button key={preset.label} className={`secondary-button${active ? ' is-active' : ''}`} aria-pressed={active} onClick={() => { setFrom(preset.from); setTo(preset.to) }}>
              {preset.label}
            </button>
          )
        })}
      </div>

      <div className="export-range">
        <label>
          From
          <input type="date" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} />
        </label>
        <label>
          To
          <input type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} />
        </label>
      </div>

      <p className={invalid ? 'field-error' : 'period-context'} role="status">
        {invalid
          ? 'The start date must be on or before the end date.'
          : !from || !to
            ? 'Choose a start and end date.'
            : inRange.length
              ? `${inRange.length} payment${inRange.length === 1 ? '' : 's'} totalling ${naira(total)} between ${formatDate(from)} and ${formatDate(to)}.`
              : `No payments between ${formatDate(from)} and ${formatDate(to)}.`}
      </p>

      <div className="export-actions">
        <DownloadButton disabled={!canDownload} onDownload={() => downloadPaymentHistoryPdf(student, inRange, from, to)}>
          Download PDF
        </DownloadButton>
        <DownloadButton className="secondary-button" disabled={!canDownload} onDownload={() => downloadPaymentHistoryCsv(student, inRange, from, to)}>
          Download CSV
        </DownloadButton>
      </div>
    </section>
  )
}
