'use client'

import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { ClassFeesTab } from '@/components/fee-structure/class-fees-tab'
import { ClassesTab } from '@/components/fee-structure/classes-tab'
import { FeeCategoriesTab } from '@/components/fee-structure/fee-categories-tab'
import { FeeStructureModal, type FeeModalType } from '@/components/fee-structure/fee-structure-modal'
import { SessionsTab } from '@/components/fee-structure/sessions-tab'
import { useAcademicPeriod } from '@/components/providers/academic-period-provider'
import { classFeeAssignments, feeCategories, schoolClasses } from '@/lib/data/fee-structure'
import type { AcademicSession, FeeCategory } from '@/lib/types'
import './fee-structure.css'

const tabs = ['Fee Categories', 'Class Fees', 'Classes', 'Sessions & Terms'] as const
type Tab = (typeof tabs)[number]

const emptyAmounts = [0, 0, 0, 0, 0]

export function FeeStructureView() {
  const { session, term } = useAcademicPeriod()
  const [tab, setTab] = useState<Tab>('Fee Categories')
  const [categories] = useState(feeCategories)
  const [modal, setModal] = useState<FeeModalType | null>(null)
  const [editing, setEditing] = useState<FeeCategory | AcademicSession | null>(null)
  const [notice, setNotice] = useState('')
  const [assignClass, setAssignClass] = useState('Primary 1')
  const [amounts, setAmounts] = useState(classFeeAssignments['Primary 1'] ?? emptyAmounts)
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const activeCategories = categories.filter(c => c.active).slice(0, 5)

  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  const open = (type: FeeModalType, item: FeeCategory | AcademicSession | null = null) => {
    setEditing(item)
    setModal(type)
  }
  const openAssign = (className: string) => {
    setAssignClass(className)
    setAmounts(classFeeAssignments[className] ?? emptyAmounts)
    setModal('assign')
  }
  const changeAssignClass = (className: string) => {
    setAssignClass(className)
    setAmounts(classFeeAssignments[className] ?? emptyAmounts)
  }
  const save = (message: string) => {
    if (!window.confirm(message)) return
    setModal(null)
    setNotice('Saved successfully. Historical payment records remain unchanged.')
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setNotice(''), 3500)
  }

  return (
    <>
      {notice && <div className="fee-notice"><Check /> {notice}</div>}
      <div className="fee-tabs" role="tablist">
        {tabs.map(t => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Fee Categories' && <FeeCategoriesTab categories={categories} onAdd={() => open('category')} onEdit={c => open('category', c)} />}
      {tab === 'Class Fees' && <ClassFeesTab classes={schoolClasses} session={session} term={term} activeCategories={activeCategories} onAssign={openAssign} onCopy={() => open('copy')} />}
      {tab === 'Classes' && <ClassesTab classes={schoolClasses} onAdd={() => open('class')} />}
      {tab === 'Sessions & Terms' && <SessionsTab onAdd={() => open('session')} onEdit={s => open('session', s)} />}

      {modal && (
        <FeeStructureModal
          type={modal}
          editing={editing}
          session={session}
          term={term}
          assignClass={assignClass}
          onAssignClassChange={changeAssignClass}
          amounts={amounts}
          onAmountsChange={setAmounts}
          activeCategories={activeCategories}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
    </>
  )
}
