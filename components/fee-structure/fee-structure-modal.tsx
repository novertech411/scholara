'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Save } from 'lucide-react'
import { Modal } from '@/components/shared/modal'
import { copyClassFees, saveAcademicSession, saveClass, saveClassFees, saveFeeCategory, setCurrentPeriod } from '@/lib/fee-structure/actions'
import { levelLabels, type ClassLevel, type ClassRow, type FeeCategoryRow, type FeeStructureData } from '@/lib/fee-structure/types'
import { naira, nairaOrDash } from '@/lib/format'
import { parseAmount, sumAmounts } from '@/lib/group-payments'
import type { ActionResult } from '@/lib/groups/types'
import { termNames, type SessionOption } from '@/lib/types'

export type FeeModalState =
  | { type: 'category'; editing: FeeCategoryRow | null }
  | { type: 'assign'; classId: string }
  | { type: 'copy' }
  | { type: 'class'; editing: ClassRow | null }
  | { type: 'session'; editing: SessionOption | null }
  | { type: 'current' }

type Props = {
  modal: FeeModalState
  data: FeeStructureData
  sessions: SessionOption[]
  /** The term shown on the Class Fees tab, where the assign and copy forms start. */
  termId: string
  onClose: () => void
  onSaved: (message: string) => void
}

const titles = {
  category: ['Add Fee Category', 'Edit Fee Category'],
  assign: ['Assign Class Fees', 'Assign Class Fees'],
  copy: ['Copy Fee Assignment', 'Copy Fee Assignment'],
  class: ['Add Class', 'Edit Class'],
  session: ['Add Academic Session', 'Edit Academic Session'],
  current: ['Change Current Term', 'Change Current Term'],
} as const

const descriptions: Record<FeeModalState['type'], string> = {
  category: 'Fee types your school charges.',
  assign: 'A fee left empty is not charged to this class.',
  copy: 'The destination will charge exactly what the source charges. Its existing fees for that term are replaced.',
  class: 'Classes students can be enrolled in.',
  session: 'Enter the session dates and all three terms.',
  current: 'New payments and every balance on the dashboard use this term.',
}

const levels = Object.keys(levelLabels) as ClassLevel[]

/** Every term as a choice, newest session first. */
export const termChoices = (sessions: SessionOption[]) =>
  [...sessions].reverse().flatMap(s => s.terms.map(t => ({ id: t.id, label: `${t.name}, ${s.name}` })))

export function FeeStructureModal({ modal, data, sessions, termId, onClose, onSaved }: Props) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const editing = 'editing' in modal && modal.editing

  /** Runs a save, then refreshes the page. Problems stay in the modal. */
  const save = <T,>(action: () => Promise<ActionResult<T>>, message: string | ((data: T) => string)) => {
    setError('')
    startTransition(async () => {
      try {
        const result = await action()
        if (!result.ok) return setError(result.error)
        router.refresh()
        onSaved(typeof message === 'string' ? message : message(result.data))
      } catch {
        setError('We could not reach the server, so this may not have saved. Check your connection and try again.')
      }
    })
  }

  const form = { data, sessions, termId, save, setError }

  return (
    <Modal
      variant="wide"
      eyebrow="Configuration"
      title={titles[modal.type][editing ? 1 : 0]}
      description={descriptions[modal.type]}
      onClose={pending ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="secondary-action" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="submit" form="fee-form" className="primary-action" disabled={pending}>
            {pending ? <><Loader2 className="spin" /> Saving…</> : <><Save /> {modal.type === 'assign' ? 'Save Fee Assignment' : modal.type === 'copy' ? 'Copy fees' : 'Save changes'}</>}
          </button>
        </>
      }
    >
      {modal.type === 'category' && <CategoryForm {...form} editing={modal.editing} />}
      {modal.type === 'assign' && <AssignForm {...form} initialClass={modal.classId} />}
      {modal.type === 'copy' && <CopyForm {...form} />}
      {modal.type === 'class' && <ClassForm {...form} editing={modal.editing} />}
      {modal.type === 'session' && <SessionForm {...form} editing={modal.editing} />}
      {modal.type === 'current' && <CurrentForm {...form} />}
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>
  )
}

type FormProps = {
  data: FeeStructureData
  sessions: SessionOption[]
  termId: string
  save: <T>(action: () => Promise<ActionResult<T>>, message: string | ((data: T) => string)) => void
  setError: (message: string) => void
}

const submitWith = (run: () => void) => (event: React.FormEvent) => {
  event.preventDefault()
  run()
}

function CategoryForm({ editing, save, setError }: FormProps & { editing: FeeCategoryRow | null }) {
  const [name, setName] = useState(editing?.name ?? '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [active, setActive] = useState(editing?.active ?? true)

  const submit = () => {
    if (!name.trim()) return setError('Enter a name for this fee category.')
    save(() => saveFeeCategory({ id: editing?.id ?? '', name, description, active }), 'Fee category saved.')
  }

  return (
    <form id="fee-form" className="modal-fields" onSubmit={submitWith(submit)} noValidate>
      <label>Category name<input value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="e.g. Medical Fee" autoFocus /></label>
      <label>Description<input value={description} maxLength={300} onChange={e => setDescription(e.target.value)} placeholder="Charged every term" /></label>
      <label className="toggle-row">Status <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /><span>Active</span></label>
    </form>
  )
}

function AssignForm({ data, sessions, termId, initialClass, save, setError }: FormProps & { initialClass: string }) {
  const active = data.categories.filter(c => c.active)
  const choices = termChoices(sessions)
  const [classId, setClassId] = useState(initialClass)
  const [term, setTerm] = useState(termId || choices[0]?.id || '')

  const textFor = (c: string, t: string) =>
    Object.fromEntries(active.map(category => {
      const amount = data.assignments.find(a => a.classId === c && a.categoryId === category.id && a.termId === t)?.amount
      return [category.id, amount ? String(amount) : '']
    }))
  const [amounts, setAmounts] = useState<Record<string, string>>(() => textFor(initialClass, term))

  const change = (nextClass: string, nextTerm: string) => {
    setClassId(nextClass)
    setTerm(nextTerm)
    setAmounts(textFor(nextClass, nextTerm))
    setError('')
  }

  const parsed = Object.values(amounts).map(text => (text.trim() === '' ? 0 : parseAmount(text)))
  const total = sumAmounts(parsed.map(a => a ?? 0))
  const paymentCount = data.paymentCounts.find(p => p.classId === classId && p.termId === term)?.count ?? 0
  const className = data.classes.find(c => c.id === classId)?.name ?? ''

  const submit = () => {
    if (parsed.some(a => a === null)) return setError('Each fee must be a valid amount of money.')
    save(() => saveClassFees({ classId, termId: term, amounts: active.map(c => ({ categoryId: c.id, amount: amounts[c.id] ?? '' })) }), `Fees saved for ${className}. Historical payment records remain unchanged.`)
  }

  return (
    <form id="fee-form" onSubmit={submitWith(submit)} noValidate>
      <div className="modal-fields two">
        <label>Class<select value={classId} onChange={e => change(e.target.value, term)}>{data.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Session and term<select value={term} onChange={e => change(classId, e.target.value)}>{choices.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
      </div>
      {paymentCount > 0 && (
        <div className="warning">
          Warning: {paymentCount} payment{paymentCount === 1 ? ' has' : 's have'} already been recorded for {className} this term. Changing fees will affect outstanding balances for students who haven&apos;t fully paid.
        </div>
      )}
      <div className="amount-list">
        {active.map(c => (
          <label key={c.id}>
            {c.name}
            <input inputMode="decimal" autoComplete="off" value={amounts[c.id] ?? ''} placeholder="0" onChange={e => setAmounts(current => ({ ...current, [c.id]: e.target.value }))} />
          </label>
        ))}
      </div>
      <div className="total-row"><span>Calculated total</span><strong>{nairaOrDash(total)}</strong></div>
    </form>
  )
}

function CopyForm({ data, sessions, termId, save }: FormProps) {
  const choices = termChoices(sessions)
  const firstClass = data.classes[0]?.id ?? ''
  const startTerm = termId || choices[0]?.id || ''
  const [fromClass, setFromClass] = useState(firstClass)
  const [fromTerm, setFromTerm] = useState(startTerm)
  const [toClass, setToClass] = useState(data.classes[1]?.id ?? firstClass)
  const [toTerm, setToTerm] = useState(startTerm)

  const source = data.assignments.filter(a => a.classId === fromClass && a.termId === fromTerm)
  const nameOf = (categoryId: string) => data.categories.find(c => c.id === categoryId)?.name ?? ''
  const paymentCount = data.paymentCounts.find(p => p.classId === toClass && p.termId === toTerm)?.count ?? 0

  const submit = () => save(() => copyClassFees({ fromClassId: fromClass, fromTermId: fromTerm, toClassId: toClass, toTermId: toTerm }), count => `${count} fee${count === 1 ? '' : 's'} copied.`)

  const classOptions = data.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)
  const termOptions = choices.map(t => <option key={t.id} value={t.id}>{t.label}</option>)

  return (
    <form id="fee-form" onSubmit={submitWith(submit)} noValidate>
      <div className="modal-fields two">
        <label>Source class<select value={fromClass} onChange={e => setFromClass(e.target.value)}>{classOptions}</select></label>
        <label>Source term<select value={fromTerm} onChange={e => setFromTerm(e.target.value)}>{termOptions}</select></label>
        <label>Destination class<select value={toClass} onChange={e => setToClass(e.target.value)}>{classOptions}</select></label>
        <label>Destination term<select value={toTerm} onChange={e => setToTerm(e.target.value)}>{termOptions}</select></label>
        <div className="copy-review">
          {source.length ? `Review: ${source.map(a => `${nameOf(a.categoryId)} ${naira(a.amount)}`).join(' · ')}` : 'That class has no fees set for that term, so there is nothing to copy.'}
        </div>
      </div>
      {paymentCount > 0 && <div className="warning">Warning: {paymentCount} payment{paymentCount === 1 ? ' has' : 's have'} already been recorded for the destination. Replacing its fees will affect outstanding balances.</div>}
    </form>
  )
}

function ClassForm({ editing, save, setError }: FormProps & { editing: ClassRow | null }) {
  const [name, setName] = useState(editing?.name ?? '')
  const [code, setCode] = useState(editing?.code ?? '')
  const [level, setLevel] = useState<ClassLevel>(editing?.level ?? 'primary')
  const [active, setActive] = useState(editing?.active ?? true)

  const submit = () => {
    if (!name.trim()) return setError('Enter a name for this class.')
    if (!code.trim()) return setError('Enter a short code for this class.')
    save(() => saveClass({ id: editing?.id ?? '', name, code, level, active }), 'Class saved.')
  }

  return (
    <form id="fee-form" className="modal-fields" onSubmit={submitWith(submit)} noValidate>
      <label>Class name<input value={name} maxLength={60} onChange={e => setName(e.target.value)} placeholder="e.g. Primary 1" autoFocus /></label>
      <label>Short code<input value={code} maxLength={20} onChange={e => setCode(e.target.value)} placeholder="e.g. P1" /></label>
      <label>Level<select value={level} onChange={e => setLevel(e.target.value as ClassLevel)}>{levels.map(l => <option key={l} value={l}>{levelLabels[l]}</option>)}</select></label>
      <label className="toggle-row">Status <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /><span>Active</span></label>
    </form>
  )
}

function SessionForm({ editing, save }: FormProps & { editing: SessionOption | null }) {
  const [name, setName] = useState(editing?.name ?? '')
  const [startDate, setStartDate] = useState(editing?.startDate ?? '')
  const [endDate, setEndDate] = useState(editing?.endDate ?? '')
  const [terms, setTerms] = useState(() => termNames.map(termName => {
    const existing = editing?.terms.find(t => t.name === termName)
    return { name: termName as string, startDate: existing?.startDate ?? '', endDate: existing?.endDate ?? '' }
  }))

  const setTerm = (index: number, key: 'startDate' | 'endDate', value: string) => setTerms(current => current.map((t, i) => (i === index ? { ...t, [key]: value } : t)))

  const submit = () => save(() => saveAcademicSession({ id: editing?.id ?? '', name, startDate, endDate, terms }), 'Session saved.')

  return (
    <form id="fee-form" className="modal-fields two" onSubmit={submitWith(submit)} noValidate>
      <label>Session name<input value={name} maxLength={20} onChange={e => setName(e.target.value)} placeholder="e.g. 2027/2028" autoFocus /></label>
      <span />
      <label>Start date<input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></label>
      <label>End date<input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></label>
      {terms.map((t, i) => [
        <label key={`${t.name}-start`}>{t.name} starts<input type="date" value={t.startDate} onChange={e => setTerm(i, 'startDate', e.target.value)} /></label>,
        <label key={`${t.name}-end`}>{t.name} ends<input type="date" value={t.endDate} onChange={e => setTerm(i, 'endDate', e.target.value)} /></label>,
      ])}
    </form>
  )
}

function CurrentForm({ sessions, save }: FormProps) {
  const current = sessions.find(s => s.isCurrent) ?? sessions.at(-1)
  const [sessionId, setSessionId] = useState(current?.id ?? '')
  const session = sessions.find(s => s.id === sessionId)
  const [termId, setTermId] = useState(current?.terms.find(t => t.isCurrent)?.id ?? current?.terms[0]?.id ?? '')

  const changeSession = (next: string) => {
    setSessionId(next)
    setTermId(sessions.find(s => s.id === next)?.terms[0]?.id ?? '')
  }

  const submit = () => save(() => setCurrentPeriod(sessionId, termId), 'Current term changed.')

  return (
    <form id="fee-form" onSubmit={submitWith(submit)} noValidate>
      <div className="modal-fields two">
        <label>Session<select value={sessionId} onChange={e => changeSession(e.target.value)}>{[...sessions].reverse().map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label>Term<select value={termId} onChange={e => setTermId(e.target.value)}>{session?.terms.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      </div>
      <div className="warning">Warning: this moves the whole school to the chosen term. Students only owe fees in a session once they are in a class for it, so check they are enrolled when you start a new session.</div>
    </form>
  )
}
