import { naira } from '@/lib/format'

export function PaymentProgress({ paid, total }: { paid: number; total: number }) {
  const percent = total ? Math.min(Math.round((paid / total) * 100), 100) : 0
  return (
    <>
      <div className="progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Fees paid">
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <p className="progress-text">
        {naira(paid)} of {naira(total)} paid ({percent}%)
      </p>
    </>
  )
}
