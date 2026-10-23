import { ChevronDown } from 'lucide-react'
import { Card } from '@/components/shared/card'

export function CollectionsChart({ data }: { data: number[] }) {
  return (
    <Card
      className="chart-card"
      title="Collections over time"
      description="Daily collections for September 2026"
      action={<button className="ghost-button">This month <ChevronDown /></button>}
    >
      <div className="fake-chart">
        <div className="y-labels"><span>₦300k</span><span>₦200k</span><span>₦100k</span><span>₦0</span></div>
        <div className="chart-bars">
          {data.map((height, i) => (
            <div className="chart-bar-wrap" key={i}>
              <div className="chart-bar" style={{ height: `${height}%` }} />
              <span>{i + 1}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}
