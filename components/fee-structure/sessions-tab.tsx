import { StatusBadge } from '@/components/shared/status-badge'
import { EditAction, FeePanel } from '@/components/fee-structure/fee-panel'
import { formatDate } from '@/lib/format'
import type { SessionOption } from '@/lib/types'

const tones = { Current: 'current', Upcoming: 'upcoming', Completed: 'inactive' } as const

type Props = { sessions: SessionOption[]; canEdit: boolean; onAdd: () => void; onEdit: (session: SessionOption) => void; onSetCurrent: () => void }

export function SessionsTab({ sessions, canEdit, onAdd, onEdit, onSetCurrent }: Props) {
  return (
    <FeePanel title="Sessions & Terms" description="Set academic periods and the terms within them." action={canEdit ? 'Add Session' : undefined} onAction={onAdd}>
      {canEdit && (
        <div className="fee-toolbar">
          <button className="secondary-action" onClick={onSetCurrent}>Change current term</button>
        </div>
      )}
      <div className="session-list">
        {sessions.map(s => (
          <article className="session-card" key={s.id}>
            <div>
              <div className="session-title">
                <h3>{s.name}</h3>
                <StatusBadge tone={tones[s.status]}>
                  {s.status}
                  {s.status === 'Current' ? ' Session' : ''}
                </StatusBadge>
              </div>
              <p>{formatDate(s.startDate)} — {formatDate(s.endDate)}</p>
              <div className="terms">
                {s.terms.map(t => (
                  <span key={t.id}>{t.name}{t.isCurrent ? ' (current)' : ''} <b>{formatDate(t.startDate)} — {formatDate(t.endDate)}</b></span>
                ))}
              </div>
            </div>
            {canEdit && <EditAction onClick={() => onEdit(s)} />}
          </article>
        ))}
      </div>
    </FeePanel>
  )
}
