import { Card } from '@/components/shared/card'
import { naira } from '@/lib/format'

/** Rounds up to 1, 2 or 5 times a power of ten, so the axis reads cleanly. */
function niceStep(value: number) {
  if (value <= 0) return 1000
  const power = 10 ** Math.floor(Math.log10(value))
  const scaled = value / power
  return (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10) * power
}

const shortNaira = (value: number) => {
  if (value >= 1_000_000) return `₦${+(value / 1_000_000).toFixed(1)}m`
  if (value >= 1000) return `₦${+(value / 1000).toFixed(1)}k`
  return `₦${value}`
}

/** `data` holds the total for each day of the month, starting at the 1st. */
export function CollectionsChart({ data, monthLabel }: { data: number[]; monthLabel: string }) {
  const step = niceStep(Math.max(...data, 0) / 3)
  const top = step * 3
  // A label on every day would not fit on a phone.
  const showLabel = (day: number) => data.length <= 12 || day === 1 || day % 5 === 0

  return (
    <Card className="chart-card" title="Collections over time" description={`Daily collections for ${monthLabel}`}>
      <div className="fake-chart">
        <div className="y-labels">{[3, 2, 1, 0].map(n => <span key={n}>{shortNaira(step * n)}</span>)}</div>
        <div className="chart-bars">
          {data.map((total, i) => (
            <div className="chart-bar-wrap" key={i} title={`Day ${i + 1}: ${naira(total)}`}>
              <div className="chart-bar" style={{ height: `${(total / top) * 100}%` }} />
              <span>{showLabel(i + 1) ? i + 1 : ' '}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}
