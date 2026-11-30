import { GraduationCap } from 'lucide-react'
import { bursaryTagText } from '@/lib/bursaries/format'
import type { BursaryTag as Bursary } from '@/lib/types'
import './bursaries.css'

/** "🎓 Staff Child – 50%" in the bursary's colour. Text stays dark, so any colour stays readable. */
export function BursaryTag({ bursary, note }: { bursary: Pick<Bursary, 'name' | 'mode' | 'value' | 'color'>; note?: string }) {
  return (
    <span className="bursary-tag" style={{ '--tag-color': bursary.color } as React.CSSProperties}>
      <GraduationCap aria-hidden="true" />
      <span>{bursaryTagText(bursary)}{note && <small> · {note}</small>}</span>
    </span>
  )
}
