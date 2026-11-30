'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ChevronRight, Loader2, Printer } from 'lucide-react'
import { Modal } from '@/components/shared/modal'
import { SearchInput } from '@/components/shared/search-input'
import { paymentMethods } from '@/lib/data/payments'
import { school } from '@/lib/data/school'
import { formatDate, naira, todayIso } from '@/lib/format'
import { methodValues, parseAmount } from '@/lib/group-payments'
import { getPaymentContext, recordPayment, searchStudentsForPayment } from '@/lib/payments/actions'
import type { PaymentContext, PaymentReceipt } from '@/lib/payments/types'
import type { FeeBreakdown } from '@/lib/student-finance'
import { useDebouncedSearch } from '@/lib/use-debounced-search'
import './record-payment.css'

type Step = 'find' | 'details' | 'confirm' | 'receipt'

const steps: [Step, string][] = [['find', 'Find student'], ['details', 'Payment details'], ['confirm', 'Confirm']]

/**
 * The term's bill: each fee at its standard amount, then the original total, the bursary
 * and any other discounts, and what is due after them.
 */
function BillLines({ breakdown, paid, outstanding }: { breakdown: FeeBreakdown; paid: number; outstanding: number }) {
  const items = breakdown.rows.filter(row => row.kind === 'item')
  const bursary = breakdown.bursary
  const otherDiscounts = breakdown.adjustmentTotal - (bursary?.amount ?? 0)
  return (
    <ul className="record-lines">
      {items.map(row => (
        <li key={row.item}><span>{row.item}</span><span>{naira(row.standard)}</span></li>
      ))}
      {breakdown.hasAdjustments || bursary ? (
        <>
          <li className="subtotal"><span>Original fees</span><span>{naira(breakdown.standardTotal)}</span></li>
          {bursary && (
            <li className="discount">
              <span>Bursary · {bursary.name} ({bursary.discount})</span>
              <span>-{naira(bursary.amount)}</span>
            </li>
          )}
          {otherDiscounts > 0 && <li className="discount"><span>Other fee adjustments</span><span>-{naira(otherDiscounts)}</span></li>}
          <li className="subtotal"><span>Amount due after discounts</span><span>{naira(breakdown.total)}</span></li>
        </>
      ) : (
        <li className="subtotal"><span>Total fees</span><span>{naira(breakdown.total)}</span></li>
      )}
      <li><span>Already paid</span><span>{naira(paid)}</span></li>
      <li className="total"><span>Outstanding</span><span>{naira(outstanding)}</span></li>
    </ul>
  )
}

/** `studentId` skips the search, for use on a student's own profile. */
export function PaymentModal({ studentId, onClose }: { studentId?: string; onClose: () => void }) {
  const router = useRouter()
  const [step, setStep] = useState<Step>(studentId ? 'details' : 'find')
  const [query, setQuery] = useState('')
  const [context, setContext] = useState<PaymentContext | null>(null)
  const [loadingStudent, setLoadingStudent] = useState(Boolean(studentId))
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState(paymentMethods[0])
  const [date, setDate] = useState(todayIso)
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null)
  const [pending, startTransition] = useTransition()
  // Reused while the details are unchanged, so retrying after a lost connection cannot pay twice.
  const request = useRef<{ key: string; id: string } | null>(null)

  const { results, loading, error: searchError } = useDebouncedSearch(query, searchStudentsForPayment)

  const selectStudent = async (id: string) => {
    setLoadingStudent(true)
    setError('')
    try {
      const result = await getPaymentContext(id)
      if (!result.ok) {
        setError(result.error)
        setStep('find')
        return
      }
      setContext(result.data)
      setStep('details')
    } catch {
      setError('Could not load this student. Please check your connection and try again.')
      setStep('find')
    } finally {
      setLoadingStudent(false)
    }
  }

  const initialStudent = useRef(studentId)
  useEffect(() => {
    if (initialStudent.current) void selectStudent(initialStudent.current)
  }, [])

  const outstanding = context?.student.outstanding ?? 0
  const parsed = parseAmount(amount)

  const review = (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (!parsed) return setFieldError('Enter the amount received, as a number greater than ₦0.')
    if (parsed > outstanding) return setFieldError(`This is more than the student owes. The most you can record is ${naira(outstanding)}.`)
    setFieldError('')
    if (!date) return setError('Enter the payment date.')
    if (date > todayIso()) return setError('The payment date cannot be in the future.')
    setStep('confirm')
  }

  const submit = () => {
    if (!context || !parsed) return
    const payload = { studentId: context.student.studentId, amount: String(parsed), method: methodValues[method], date, transactionReference: reference, notes }
    const key = JSON.stringify(payload)
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() }
    const requestId = request.current.id

    setError('')
    startTransition(async () => {
      try {
        const result = await recordPayment({ ...payload, requestId })
        if (!result.ok) return setError(result.error)
        setReceipt(result.data)
        setStep('receipt')
        router.refresh()
      } catch {
        setError('We could not reach the server, so we cannot be sure this saved. Check your connection and press Record payment again. It will not be recorded twice.')
      }
    })
  }

  const close = pending ? () => {} : onClose

  if (step === 'receipt' && receipt) {
    const { payment } = receipt
    return (
      <Modal
        eyebrow="Payment recorded"
        title="Payment saved"
        description={`${payment.student}'s balance has been updated.`}
        onClose={onClose}
        footer={
          <>
            <button className="secondary-button" onClick={() => window.print()}><Printer /> Print</button>
            <button className="primary-button" onClick={onClose}>Done</button>
          </>
        }
      >
        <div className="record-receipt">
          <span className="receipt-school">{school.fullName}</span>
          <span className="field-hint">Amount received</span>
          <strong className="receipt-amount">{naira(payment.amount)}</strong>
          <dl>
            {([
              ['Receipt number', payment.receipt],
              ['Student', payment.student],
              ['Admission number', payment.admission],
              ['Class', payment.className],
              ['Payment date', formatDate(payment.date)],
              ['Method', payment.method],
              ...(payment.reference ? [['Bank reference', payment.reference]] : []),
              ['Session & term', `${payment.term}, ${payment.session}`],
              ['Balance before', naira(receipt.balanceBefore)],
              ['Balance after payment', naira(receipt.balance)],
              ['Recorded by', payment.recordedBy],
            ] as [string, string][]).map(([label, value]) => (
              <div className="info-row" key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Modal>
    )
  }

  const footer = (() => {
    if (step === 'find') return <button className="secondary-button" onClick={onClose}>Cancel</button>
    if (step === 'details') {
      return (
        <>
          <button className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="submit" form="record-payment-form" className="primary-button" disabled={!context || outstanding <= 0}>Review payment <ChevronRight /></button>
        </>
      )
    }
    return (
      <>
        <button className="secondary-button" onClick={() => { setStep('details'); setError('') }} disabled={pending}><ArrowLeft /> Go back</button>
        <button className="primary-button" onClick={submit} disabled={pending}>
          {pending ? <><Loader2 className="spin" /> Recording…</> : 'Record payment'}
        </button>
      </>
    )
  })()

  return (
    <Modal
      eyebrow="Manual record"
      title="Record a payment"
      description="Enter a school fee payment received by bank transfer or deposit."
      onClose={close}
      footer={footer}
    >
      <div className="stepper">
        {steps.map(([value, label], index) => (
          <span key={value} style={{ display: 'contents' }}>
            {index > 0 && <i />}
            <span className={step === value ? 'current' : undefined}>{index + 1} <small>{label}</small></span>
          </span>
        ))}
      </div>

      <div className="payment-modal-body">
        {step === 'find' && (
          <div className="record-search">
            <SearchInput value={query} onChange={setQuery} placeholder="Type a name or admission number" />
            {(searchError || error) && <p className="form-error" role="alert">{searchError || error}</p>}
            {loadingStudent || loading ? <p className="record-hint" role="status">Searching…</p> : null}
            {!loading && !loadingStudent && query.trim().length >= 2 && !results.length && !searchError && <p className="record-hint">No student matches that search.</p>}
            {query.trim().length < 2 && <p className="record-hint">Type at least two letters to find a student.</p>}
            {!loadingStudent && results.length > 0 && (
              <ul className="record-results">
                {results.map(s => (
                  <li key={s.studentId}>
                    <button type="button" onClick={() => selectStudent(s.studentId)}>
                      <span>
                        <strong>{s.name}</strong>
                        <small>{s.admission} · {s.className ?? 'Not in a class this session'}</small>
                      </span>
                      <b>Owes {naira(s.outstanding)}</b>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {step === 'details' && !context && (
          loadingStudent ? <p className="record-hint" role="status">Loading student…</p> : <p className="form-error" role="alert">{error || 'This student could not be loaded.'}</p>
        )}

        {step === 'details' && context && (
          <>
            <div className="record-student">
              <div>
                <strong>{context.student.name}</strong>
                <span>{context.student.admission} · {context.student.className ?? 'Not in a class this session'}</span>
                <span>{context.term}, {context.session}</span>
              </div>
              {!studentId && <button type="button" className="secondary-button" onClick={() => { setStep('find'); setContext(null); setAmount(''); setFieldError('') }}>Change</button>}
            </div>

            {context.breakdown && <BillLines breakdown={context.breakdown} paid={context.paid} outstanding={outstanding} />}

            {outstanding <= 0 ? (
              <p className="record-hint" role="status">{context.breakdown ? `${context.student.name} has nothing left to pay this term.` : `${context.student.name} is not in a class this session, so no fees are due.`}</p>
            ) : (
              <form id="record-payment-form" className="record-form" onSubmit={review} noValidate>
                <label>
                  Amount received
                  <span className="money-input">
                    <i>₦</i>
                    <input inputMode="decimal" autoComplete="off" value={amount} onChange={e => { setAmount(e.target.value); setFieldError('') }} placeholder="e.g. 65,000" aria-invalid={!!fieldError} autoFocus />
                  </span>
                  {fieldError && <span className="field-error" role="alert">{fieldError}</span>}
                </label>
                <label>
                  Payment method
                  <select value={method} onChange={e => setMethod(e.target.value)}>
                    {paymentMethods.map(m => <option key={m}>{m}</option>)}
                  </select>
                </label>
                <label>
                  Payment date
                  <input type="date" value={date} max={todayIso()} onChange={e => setDate(e.target.value)} />
                </label>
                <label>
                  Bank reference (optional)
                  <input value={reference} maxLength={120} onChange={e => setReference(e.target.value)} placeholder="From the bank alert or teller" />
                </label>
                <label>
                  Note (optional)
                  <input value={notes} maxLength={500} onChange={e => setNotes(e.target.value)} placeholder="Anything worth remembering" />
                </label>
                {error && <p className="form-error" role="alert">{error}</p>}
              </form>
            )}
          </>
        )}

        {step === 'confirm' && context && (
          <>
            <div className="record-student">
              <div>
                <strong>{context.student.name}</strong>
                <span>{context.student.admission} · {context.student.className}</span>
              </div>
            </div>
            <ul className="record-lines">
              <li className="total"><span>Amount received</span><span>{naira(parsed ?? 0)}</span></li>
              <li><span>Method</span><span>{method}</span></li>
              <li><span>Payment date</span><span>{formatDate(date)}</span></li>
              {reference.trim() && <li><span>Bank reference</span><span>{reference.trim()}</span></li>}
              {notes.trim() && <li><span>Note</span><span>{notes.trim()}</span></li>}
              <li><span>Balance after this payment</span><span>{naira(Math.max(outstanding - (parsed ?? 0), 0))}</span></li>
            </ul>
            {error && <p className="form-error" role="alert">{error}</p>}
          </>
        )}
      </div>
    </Modal>
  )
}
