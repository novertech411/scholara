'use client'

import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { ClassFeesTab } from '@/components/fee-structure/class-fees-tab'
import { ClassesTab } from '@/components/fee-structure/classes-tab'
import { FeeCategoriesTab } from '@/components/fee-structure/fee-categories-tab'
import { FeeStructureModal, termChoices, type FeeModalState } from '@/components/fee-structure/fee-structure-modal'
import { SessionsTab } from '@/components/fee-structure/sessions-tab'
import { useAcademicPeriod } from '@/components/providers/academic-period-provider'
import type { FeeStructureData } from '@/lib/fee-structure/types'
import './fee-structure.css'

const tabs = ['Fee Categories', 'Class Fees', 'Classes', 'Sessions & Terms'] as const
type Tab = (typeof tabs)[number]

export function FeeStructureView({ data, canEdit }: { data: FeeStructureData; canEdit: boolean }) {
  const { session, term, sessions } = useAcademicPeriod()
  const [tab, setTab] = useState<Tab>('Fee Categories')
  const [modal, setModal] = useState<FeeModalState | null>(null)
  const [notice, setNotice] = useState('')
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  // Starts on the school's current term.
  const termOptions = termChoices(sessions)
  const [termId, setTermId] = useState(() => sessions.find(s => s.name === session)?.terms.find(t => t.name === term)?.id ?? termOptions[0]?.id ?? '')

  const saved = (message: string) => {
    setModal(null)
    setNotice(message)
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setNotice(''), 4000)
  }

  return (
    <>
      {notice && <div className="fee-notice" role="status"><Check /> {notice}</div>}
      <div className="fee-tabs" role="tablist">
        {tabs.map(t => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Fee Categories' && <FeeCategoriesTab categories={data.categories} canEdit={canEdit} onAdd={() => setModal({ type: 'category', editing: null })} onEdit={c => setModal({ type: 'category', editing: c })} />}
      {tab === 'Class Fees' && (
        <ClassFeesTab
          classes={data.classes.filter(c => c.active)}
          termId={termId}
          termOptions={termOptions}
          onTermChange={setTermId}
          activeCategories={data.categories.filter(c => c.active)}
          assignments={data.assignments}
          canEdit={canEdit}
          onAssign={classId => setModal({ type: 'assign', classId })}
          onCopy={() => setModal({ type: 'copy' })}
        />
      )}
      {tab === 'Classes' && <ClassesTab classes={data.classes} canEdit={canEdit} onAdd={() => setModal({ type: 'class', editing: null })} onEdit={c => setModal({ type: 'class', editing: c })} />}
      {tab === 'Sessions & Terms' && <SessionsTab sessions={sessions} canEdit={canEdit} onAdd={() => setModal({ type: 'session', editing: null })} onEdit={s => setModal({ type: 'session', editing: s })} onSetCurrent={() => setModal({ type: 'current' })} />}

      {modal && <FeeStructureModal modal={modal} data={data} sessions={sessions} termId={termId} onClose={() => setModal(null)} onSaved={saved} />}
    </>
  )
}
