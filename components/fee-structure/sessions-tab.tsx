import { StatusBadge } from '@/components/shared/status-badge'
import { EditAction, FeePanel } from '@/components/fee-structure/fee-panel'
import { sessionHistory } from '@/lib/data/fee-structure'
import type { AcademicSession } from '@/lib/types'

const tones = { Current: 'current', Upcoming: 'upcoming', Completed: 'inactive' } as const

export function SessionsTab({ onAdd, onEdit }: { onAdd: () => void; onEdit: (session: AcademicSession) => void }) {
  return (
    <FeePanel title="Sessions & Terms" description="Set academic periods and the terms within them." action="Add Session" onAction={onAdd}>
      <div className="session-list">
        {sessionHistory.map(s => (
          <article className="session-card" key={s.name}>
            <div>
              <div className="session-title">
                <h3>{s.name}</h3>
                <StatusBadge tone={tones[s.status]}>
                  {s.status}
                  {s.status === 'Current' ? ' Session' : ''}
                </StatusBadge>
              </div>
              <p>{s.period}</p>
              <div className="terms">
                <span>First Term <b>Sep — Dec</b></span>
                <span>Second Term <b>Jan — Apr</b></span>
                <span>Third Term <b>Apr — Jul</b></span>
              </div>
            </div>
            <EditAction onClick={() => onEdit(s)} />
          </article>
        ))}
      </div>
    </FeePanel>
  )
}
