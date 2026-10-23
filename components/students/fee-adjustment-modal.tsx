'use client'

import { useState } from 'react'
import { ArrowLeft, Check, ChevronRight } from 'lucide-react'
import { Modal } from '@/components/shared/modal'
import { getClassFees } from '@/lib/data/fee-structure'
import { academicTerms } from '@/lib/data/school'
import { naira } from '@/lib/format'
import { adjustmentTypes, TOTAL_FEES, type AdjustmentType, type Enrollment, type FeeAdjustment, type StudentRecord } from '@/lib/types'

type Props = {
  student: StudentRecord
  /** Sessions the student is enrolled in; the session dropdown offers only these. */
  enrollments: Enrollment[]
  session: string
  term: string
  onClose: () => void
  onSave: (adjustment: FeeAdjustment) => void
}

type Errors = Partial<Record<'amount' | 'reason', string>>

export function FeeAdjustmentModal({ student, enrollments, session: initialSession, term: initialTerm, onClose, onSave }: Props) {
  const [type, setType] = useState<AdjustmentType>(adjustmentTypes[0])
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [appliedTo, setAppliedTo] = useState(TOTAL_FEES)
  const [session, setSession] = useState(initialSession)
  const [term, setTerm] = useState(initialTerm)
  const [errors, setErrors] = useState<Errors>({})
  const [confirming, setConfirming] = useState(false)

  const className = enrollments.find(e => e.session === session)?.className ?? student.className
  const feeItems = getClassFees(className, session)
  const maxAmount = appliedTo === TOTAL_FEES ? feeItems.reduce((sum, f) => sum + f.amount, 0) : (feeItems.find(f => f.category === appliedTo)?.amount ?? 0)

  const changeSession = (next: string) => {
    setSession(next)
    // The new session's class may not charge the selected item.
    const nextClass = enrollments.find(e => e.session === next)?.className ?? student.className
    if (!getClassFees(nextClass, next).some(f => f.category === appliedTo)) setAppliedTo(TOTAL_FEES)
  }

  const review = () => {
    const value = Number(amount)
    const next: Errors = {}
    if (!amount || !Number.isFinite(value) || value <= 0) next.amount = 'Enter a discount amount greater than ₦0.'
    else if (value > maxAmount) next.amount = `The discount can't be more than ${naira(maxAmount)}, the amount charged for ${appliedTo === TOTAL_FEES ? 'total fees' : appliedTo}.`
    if (!reason.trim()) next.reason = 'Give a reason so the adjustment can be audited later.'
    setErrors(next)
    if (!Object.keys(next).length) setConfirming(true)
  }

  const save = () =>
    onSave({ id: `adj-${Date.now()}`, studentId: student.id, type, amount: Number(amount), reason: reason.trim(), appliedTo, session, term })

  if (confirming) {
    return (
      <Modal
        eyebrow="Confirm adjustment"
        title="Save this fee adjustment?"
        description={`This changes what ${student.name} owes. Payments already recorded are not affected.`}
        onClose={onClose}
        footer={
          <>
            <button className="secondary-button" onClick={() => setConfirming(false)}><ArrowLeft /> Go back</button>
            <button className="primary-button" onClick={save}><Check /> Confirm and save</button>
          </>
        }
      >
        <dl className="info-list confirm-list">
          {[
            ['Student', `${student.name} (${student.admission})`],
            ['Adjustment', type],
            ['Discount', naira(Number(amount))],
            ['Applied to', appliedTo],
            ['Period', `${term}, ${session}`],
            ['Reason', reason.trim()],
          ].map(([label, value]) => (
            <div className="info-row" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Modal>
    )
  }

  return (
    <Modal
      eyebrow={`${student.name} · ${className}`}
      title="Add fee adjustment"
      description="Reduce what this student owes, for example for a scholarship or sibling discount."
      onClose={onClose}
      footer={
        <>
          <button className="secondary-button" onClick={onClose}>Cancel</button>
          <button className="primary-button" onClick={review}>Save adjustment <ChevronRight /></button>
        </>
      }
    >
      <div className="form-grid adjustment-form">
        <label>
          Adjustment type
          <select value={type} onChange={e => setType(e.target.value as AdjustmentType)}>
            {adjustmentTypes.map(t => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>
          Amount (₦)
          <input type="number" inputMode="numeric" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="e.g. 10000" aria-invalid={!!errors.amount} aria-describedby="adj-amount-hint" />
          <span id="adj-amount-hint" className={errors.amount ? 'field-error' : 'field-hint'}>{errors.amount ?? 'A positive number is a discount.'}</span>
        </label>
        <label>
          Applied to
          <select value={appliedTo} onChange={e => setAppliedTo(e.target.value)}>
            <option>{TOTAL_FEES}</option>
            {feeItems.map(f => <option key={f.category} value={f.category}>{f.category} ({naira(f.amount)})</option>)}
          </select>
        </label>
        <label>
          Session
          <select value={session} onChange={e => changeSession(e.target.value)}>
            {enrollments.map(e => <option key={e.session}>{e.session}</option>)}
          </select>
        </label>
        <label>
          Term
          <select value={term} onChange={e => setTerm(e.target.value)}>
            {academicTerms.map(t => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="span-2">
          Reason (required)
          <input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Younger sibling enrolled in Primary 3" aria-invalid={!!errors.reason} aria-describedby="adj-reason-hint" />
          {errors.reason && <span id="adj-reason-hint" className="field-error">{errors.reason}</span>}
        </label>
      </div>
    </Modal>
  )
}
