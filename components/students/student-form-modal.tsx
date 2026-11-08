'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronRight, Loader2, X } from 'lucide-react'
import { Modal } from '@/components/shared/modal'
import { todayIso } from '@/lib/format'
import { createStudent, findGuardians, updateStudent } from '@/lib/students/actions'
import { relationshipOptions, studentStatusOptions, type GuardianFormValues, type StudentFormValues } from '@/lib/students/types'
import type { ClassOption } from '@/lib/types'
import { useDebouncedSearch } from '@/lib/use-debounced-search'
import '@/components/payments/record-payment.css'

type Props = {
  /** Omit both to add a new student. */
  studentId?: string
  initial?: StudentFormValues
  classes: ClassOption[]
  onClose: () => void
}

const steps = ['Student details', 'Guardian', 'Class'] as const

const emptyGuardian: GuardianFormValues = { id: '', fullName: '', phone: '', email: '', address: '', relationship: 'father' }

const emptyForm = (): StudentFormValues => ({
  firstName: '',
  lastName: '',
  middleName: '',
  admission: '',
  gender: '',
  dateOfBirth: '',
  dateOfAdmission: todayIso(),
  status: 'active',
  classId: '',
  admissionType: 'new',
  guardian: emptyGuardian,
})

export function StudentFormModal({ studentId, initial, classes, onClose }: Props) {
  const router = useRouter()
  const editing = Boolean(studentId)
  const [form, setForm] = useState<StudentFormValues>(initial ?? emptyForm)
  const [step, setStep] = useState(0)
  const [guardianQuery, setGuardianQuery] = useState('')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const { results: guardianMatches, loading: searching, error: guardianSearchError } = useDebouncedSearch(guardianQuery, findGuardians)

  const set = <K extends keyof StudentFormValues>(key: K, value: StudentFormValues[K]) => setForm(current => ({ ...current, [key]: value }))
  const setGuardian = (key: keyof GuardianFormValues, value: string) => setForm(current => ({ ...current, guardian: { ...current.guardian, [key]: value } }))

  const problemOnStep = (index: number) => {
    if (index === 0) {
      if (!form.firstName.trim() || !form.lastName.trim()) return 'Enter the student\'s first and last name.'
      if (!form.admission.trim()) return 'Enter the admission number.'
      if (form.dateOfBirth && form.dateOfBirth > todayIso()) return 'The date of birth cannot be in the future.'
    }
    if (index === 1 && (!form.guardian.fullName.trim() || !form.guardian.phone.trim())) return 'Enter the guardian\'s name and phone number.'
    if (index === 2 && !editing && !form.classId) return 'Choose a class for this student.'
    return ''
  }

  const next = (event: React.FormEvent) => {
    event.preventDefault()
    const problem = problemOnStep(step)
    setError(problem)
    if (problem) return
    if (step < steps.length - 1) return setStep(step + 1)

    startTransition(async () => {
      try {
        if (studentId) {
          const result = await updateStudent(studentId, form)
          if (!result.ok) return setError(result.error)
          router.refresh()
          onClose()
        } else {
          const result = await createStudent(form)
          if (!result.ok) return setError(result.error)
          router.push(`/dashboard/students/${result.data}`)
        }
      } catch {
        setError('We could not reach the server. Check your connection and try again.')
      }
    })
  }

  const isLast = step === steps.length - 1

  return (
    <Modal
      eyebrow={editing ? 'Edit student' : 'New student'}
      title={editing ? `Edit ${initial?.firstName} ${initial?.lastName}` : 'Add a student'}
      onClose={pending ? () => {} : onClose}
      footer={
        <>
          {step > 0
            ? <button type="button" className="secondary-button" onClick={() => { setStep(step - 1); setError('') }} disabled={pending}><ArrowLeft /> Go back</button>
            : <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>}
          <button type="submit" form="student-form" className="primary-button" disabled={pending}>
            {pending ? <><Loader2 className="spin" /> Saving…</> : isLast ? (editing ? 'Save changes' : 'Add student') : <>Continue <ChevronRight /></>}
          </button>
        </>
      }
    >
      <div className="stepper">
        {steps.map((label, index) => (
          <span key={label} style={{ display: 'contents' }}>
            {index > 0 && <i />}
            <span className={step === index ? 'current' : undefined}>{index + 1} <small>{label}</small></span>
          </span>
        ))}
      </div>

      <form id="student-form" className="record-form student-form" onSubmit={next} noValidate>
        {step === 0 && (
          <>
            <label>First name<input value={form.firstName} maxLength={80} onChange={e => set('firstName', e.target.value)} autoFocus /></label>
            <label>Last name<input value={form.lastName} maxLength={80} onChange={e => set('lastName', e.target.value)} /></label>
            <label>Middle name (optional)<input value={form.middleName} maxLength={80} onChange={e => set('middleName', e.target.value)} /></label>
            <label>
              Admission number
              <input value={form.admission} maxLength={40} onChange={e => set('admission', e.target.value)} placeholder="e.g. NPS/26/001" />
            </label>
            <label>
              Gender (optional)
              <select value={form.gender} onChange={e => set('gender', e.target.value)}>
                <option value="">Not given</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </label>
            <label>Date of birth (optional)<input type="date" value={form.dateOfBirth} max={todayIso()} onChange={e => set('dateOfBirth', e.target.value)} /></label>
            <label>Admission date<input type="date" value={form.dateOfAdmission} onChange={e => set('dateOfAdmission', e.target.value)} /></label>
            {editing && (
              <label>
                Status
                <select value={form.status} onChange={e => set('status', e.target.value)}>
                  {studentStatusOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <label>
              Is this a sibling&apos;s guardian? Search first
              <input value={guardianQuery} onChange={e => setGuardianQuery(e.target.value)} placeholder="Guardian's name or phone number" autoComplete="off" />
            </label>
            {searching && <p className="record-hint" role="status">Searching…</p>}
            {guardianSearchError && <p className="form-error" role="alert">{guardianSearchError}</p>}
            {!searching && guardianQuery.trim().length >= 2 && !guardianMatches.length && !guardianSearchError && <p className="record-hint">No guardian matches. Enter their details below.</p>}
            {guardianMatches.length > 0 && (
              <ul className="record-results">
                {guardianMatches.map(({ children, ...match }) => (
                  <li key={match.id}>
                    <button type="button" onClick={() => { set('guardian', { ...match }); setGuardianQuery('') }}>
                      <span>
                        <strong>{match.fullName}</strong>
                        <small>{match.phone}{children.length ? ` · ${children.join(', ')}` : ''}</small>
                      </span>
                      <b>Use</b>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {form.guardian.id && (
              <div className="record-student">
                <div>
                  <strong>Existing guardian</strong>
                  <span>Changes here also update this guardian for their other children.</span>
                </div>
                <button type="button" className="secondary-button" onClick={() => set('guardian', emptyGuardian)}><X /> Use a new guardian</button>
              </div>
            )}
            <label>Guardian&apos;s full name<input value={form.guardian.fullName} maxLength={120} onChange={e => setGuardian('fullName', e.target.value)} /></label>
            <label>Phone number<input type="tel" value={form.guardian.phone} maxLength={30} onChange={e => setGuardian('phone', e.target.value)} placeholder="e.g. +234 803 000 0000" /></label>
            <label>
              Relationship to student
              <select value={form.guardian.relationship} onChange={e => setGuardian('relationship', e.target.value)}>
                {relationshipOptions.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </label>
            <label>Email (optional)<input type="email" value={form.guardian.email} maxLength={200} onChange={e => setGuardian('email', e.target.value)} /></label>
            <label>Address (optional)<input value={form.guardian.address} maxLength={300} onChange={e => setGuardian('address', e.target.value)} /></label>
          </>
        )}

        {step === 2 && (
          <>
            <label>
              Class this session
              <select value={form.classId} onChange={e => set('classId', e.target.value)}>
                <option value="">{editing ? 'Not in a class' : 'Choose a class'}</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {editing && <span className="field-hint">Changing the class changes the fees this student owes this session.</span>}
            </label>
            {!editing && (
              <label>
                Type of admission
                <select value={form.admissionType} onChange={e => set('admissionType', e.target.value)}>
                  <option value="new">New student</option>
                  <option value="transfer">Transfer from another school</option>
                </select>
              </label>
            )}
          </>
        )}

        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}
