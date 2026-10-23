import { MoreHorizontal } from 'lucide-react'
import { Card } from '@/components/shared/card'
import { naira } from '@/lib/format'

type FeeProgressCardProps = { collected: number; target: number; percent: number }

export function FeeProgressCard({ collected, target, percent }: FeeProgressCardProps) {
  return (
    <Card className="breakdown-card" title="Fee collection progress" description={`${naira(collected)} of ${naira(target)}`} action={<MoreHorizontal />}>
      <div className="donut-wrap">
        <div className="donut" style={{ background: `conic-gradient(var(--lime) 0 ${percent}%, #e6ebe8 ${percent}% 100%)` }}>
          <strong>{percent}%</strong>
          <span>collected</span>
        </div>
        <div className="legend">
          <span><i className="dot paid" />Paid fees <b>{percent}%</b></span>
          <span><i className="dot due" />Outstanding <b>{100 - percent}%</b></span>
        </div>
      </div>
    </Card>
  )
}
