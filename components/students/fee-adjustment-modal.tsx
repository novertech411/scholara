'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, ChevronRight, Loader2 } from 'lucide-react'
import { Modal } from '@/components/shared/modal'
import { naira } from '@/lib/format'
import { addFeeAdjustment } from '@/lib/students/actions'
import { adjustmentTypes, termNames, TOTAL_FEES, type AdjustmentType, type Enrollment, type FeeAdjustment, type FeeItem, type SessionOption, type StudentRecord } from '@/lib/types'

type Props = {
  student: StudentRecord
  /** Sessions the student is enrolled in; the session dropdown offers only these. */
  enrollments: Enrollment[]
  feeItems: FeeItem[]
  sessions: SessionOption[]
  session: string
  term: string
  /** Demo mode has nothing to save to, so `onSaved` keeps the adjustment in memory. */
  demo: boolean
  onClose: () => void
  onSaved: (adjustment: FeeAdjustment) => void
}

type Errors = Partial<Record<'amount' | 'reason', string>>

export function FeeAdjustmentModal({ student, enrollments, feeItems: allFeeItems, sessions, session: initialSession, term: initialTerm, demo, onClose, onSaved }: Props) {
  const router = useRouter()
  const [type, setType] = useState<AdjustmentType>(adjustmentTypes[0])
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [appliedTo, setAppliedTo] = useState(TOTAL_FEES)
  const [session, setSession] = useState(initialSession)
  const [term, setTerm] = useState(initialTerm)
  const [errors, setErrors] = useState<Errors>({})
  const [confirming, setConfirming] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [pending, startTransition] = useTransition()
  // Reused while the details are unchanged, so a retry cannot apply the discount twice.
  const request = useRef<{ key: string; id: string } | null>(null)

  const className = enrollments.find(e => e.session === session)?.className ?? student.className
  const itemsFor = (s: string, t: string) => allFeeItems.filter(f => f.session === s && f.term === t)
  const feeItems = itemsFor(session, term)
  const maxAmount = appliedTo === TOTAL_FEES ? feeItems.reduce((sum, f) => sum + f.amount, 0) : (feeItems.find(f => f.category === appliedTo)?.amount ?? 0)

  // The new session or term may not charge the selected item.
  const changePeriod = (nextSession: string, nextTerm: string) => {
    setSession(nextSession)
    setTerm(nextTerm)
    if (!itemsFor(nextSession, nextTerm).some(f => f.category === appliedTo)) setAppliedTo(TOTAL_FEES)
  }

  const review = () => {
    const value = Number(amount)
    const next: Errors = {}
    if (!amount || !Number.isFinite(value) || value <= 0) next.amount = 'Enter a discount amount greater than ₦0.'
    else if (!feeItems.length) next.amount = `No fees are set for ${term}, ${session}, so there is nothing to discount.`
    else if (value > maxAmount) next.amount = `The discount can't be more than ${naira(maxAmount)}, the amount charged for ${appliedTo === TOTAL_FEES ? 'total fees' : appliedTo}.`
    if (!reason.trim()) next.reason = 'Give a reason so the adjustment can be audited later.'
    setErrors(next)
    if (!Object.keys(next).length) setConfirming(true)
  }

  const save = () => {
    const adjustment: FeeAdjustment = { id: `adj-${Date.now()}`, studentId: student.id, type, amount: Number(amount), reason: reason.trim(), appliedTo, session, term }
    if (demo) return onSaved(adjustment)

    const sessionRow = sessions.find(s => s.name === session)
    const termRow = sessionRow?.terms.find(t => t.name === term)
    if (!sessionRow || !termRow) return setSaveError('This session and term could not be found. Reload the page and try again.')

    const payload = {
      studentId: student.id,
      categoryId: appliedTo === TOTAL_FEES ? '' : (feeItems.find(f => f.category === appliedTo)?.categoryId ?? ''),
      sessionId: sessionRow.id,
      termId: termRow.id,
      type,
      amount: String(Number(amount)),
      reason: reason.trim(),
    }
    const key = JSON.stringify(payload)
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() }
    const requestId = request.current.id

    setSaveError('')
    startTransition(async () => {
      try {
        const result = await addFeeAdjustment({ ...payload, requestId })
        if (!result.ok) return setSaveError(result.error)
        router.refresh()
        onSaved(adjustment)
      } catch {
        setSaveError('We could not reach the server, so we cannot be sure this saved. Check your connection and press Confirm again. It will not be applied twice.')
      }
    })
  }

  if (confirming) {
    return (
      <Modal
        eyebrow="Confirm adjustment"
        title="Save this fee adjustment?"
        description={`This changes what ${student.name} owes. Payments already recorded are not affected.`}
        onClose={pending ? () => {} : onClose}
        footer={
          <>
            <button className="secondary-button" onClick={() => setConfirming(false)} disabled={pending}><ArrowLeft /> Go back</button>
            <button className="primary-button" onClick={save} disabled={pending}>{pending ? <><Loader2 className="spin" /> Saving…</> : <><Check /> Confirm and save</>}</button>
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
        {saveError && <p className="form-error" role="alert">{saveError}</p>}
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
          <select value={session} onChange={e => changePeriod(e.target.value, term)}>
            {enrollments.map(e => <option key={e.session}>{e.session}</option>)}
          </select>
        </label>
        <label>
          Term
          <select value={term} onChange={e => changePeriod(session, e.target.value)}>
            {termNames.map(t => <option key={t}>{t}</option>)}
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
