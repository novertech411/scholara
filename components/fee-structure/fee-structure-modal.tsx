'use client'

import { Save } from 'lucide-react'
import { Modal } from '@/components/shared/modal'
import { assignableClasses } from '@/lib/data/fee-structure'
import { academicTerms } from '@/lib/data/school'
import { nairaOrDash } from '@/lib/format'
import type { AcademicSession, FeeCategory } from '@/lib/types'

export type FeeModalType = 'category' | 'assign' | 'class' | 'session' | 'copy'

type Props = {
  type: FeeModalType
  editing: FeeCategory | AcademicSession | null
  session: string
  term: string
  assignClass: string
  onAssignClassChange: (className: string) => void
  amounts: number[]
  onAmountsChange: (amounts: number[]) => void
  activeCategories: FeeCategory[]
  onClose: () => void
  onSave: (confirmMessage: string) => void
}

const titles: Record<FeeModalType, [create: string, edit: string]> = {
  category: ['Add Fee Category', 'Edit Fee Category'],
  assign: ['Assign Class Fees', 'Assign Class Fees'],
  copy: ['Copy Fee Assignment', 'Copy Fee Assignment'],
  class: ['Add Class', 'Edit Class'],
  session: ['Add Academic Session', 'Edit Academic Session'],
}

export function FeeStructureModal(props: Props) {
  const { type, editing, session, term, assignClass, onAssignClassChange, amounts, onAmountsChange, activeCategories, onClose, onSave } = props
  const category = type === 'category' ? (editing as FeeCategory | null) : null
  const total = amounts.reduce((a, b) => a + (Number(b) || 0), 0)

  return (
    <Modal
      variant="wide"
      eyebrow="Configuration"
      title={titles[type][editing ? 1 : 0]}
      description="All changes are saved locally in this demo."
      onClose={onClose}
      footer={
        <>
          <button className="secondary-action" onClick={onClose}>Cancel</button>
          <button className="primary-action" onClick={() => onSave(type === 'assign' ? `Assign these fees to ${assignClass} for ${term}, ${session}?` : 'Save these changes?')}>
            <Save /> {type === 'assign' ? 'Save Fee Assignment' : 'Save changes'}
          </button>
        </>
      }
    >
      {type === 'category' && (
        <div className="modal-fields">
          <label>Category name<input defaultValue={category?.name} placeholder="e.g. Medical Fee" /></label>
          <label>Description<input defaultValue={category?.description} placeholder="Charged every term" /></label>
          <label className="toggle-row">Status <input type="checkbox" defaultChecked={category?.active ?? true} /><span>Active</span></label>
        </div>
      )}

      {type === 'assign' && (
        <>
          <div className="modal-fields two">
            <label>Class<select value={assignClass} onChange={e => onAssignClassChange(e.target.value)}>{assignableClasses.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Academic session<select defaultValue={session}><option>{session}</option></select></label>
            <label>Term<select defaultValue={term}>{academicTerms.map(t => <option key={t}>{t}</option>)}</select></label>
          </div>
          <div className="warning">
            Warning: 12 payments have already been recorded for {assignClass} — {term}. Changing fees will affect outstanding balance calculations for students who haven&apos;t fully paid.
          </div>
          <div className="amount-list">
            {activeCategories.map((c, i) => (
              <label key={c.name}>
                {c.name}
                <input
                  type="number"
                  min="0"
                  value={amounts[i] || ''}
                  placeholder="0"
                  onChange={e => {
                    const next = [...amounts]
                    next[i] = Number(e.target.value)
                    onAmountsChange(next)
                  }}
                />
              </label>
            ))}
          </div>
          <div className="total-row"><span>Calculated total</span><strong>{nairaOrDash(total)}</strong></div>
        </>
      )}

      {type === 'copy' && (
        <div className="modal-fields two">
          <label>Source class<select><option>Primary 1</option><option>JSS 1</option></select></label>
          <label>Source term<select><option>First Term</option><option>Second Term</option></select></label>
          <label>Destination class<select><option>Primary 2</option><option>JSS 2</option></select></label>
          <label>Destination term<select><option>First Term</option><option>Second Term</option></select></label>
          <div className="copy-review">Review: Tuition ₦35,000 · Development Levy ₦15,000 · ICT ₦5,000 · Sports ₦3,000</div>
        </div>
      )}

      {(type === 'class' || type === 'session') && (
        <div className="modal-fields">
          <label>{type === 'class' ? 'Class name' : 'Session name'}<input defaultValue={type === 'session' ? editing?.name : undefined} placeholder={type === 'class' ? 'e.g. Primary 1' : 'e.g. 2027/2028'} /></label>
          <label>{type === 'class' ? 'Short code' : 'Start date'}<input placeholder={type === 'class' ? 'e.g. P1' : '01/09/2027'} /></label>
          <label>{type === 'class' ? 'Level' : 'End date'}<input placeholder={type === 'class' ? 'Primary' : '31/07/2028'} /></label>
          <label>Status<select><option>Active</option><option>Current</option><option>Upcoming</option><option>Completed</option></select></label>
        </div>
      )}
    </Modal>
  )
}
