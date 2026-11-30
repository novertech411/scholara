'use client'

import { useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check, ChevronRight, Loader2, Sparkles } from 'lucide-react'
import { Card } from '@/components/shared/card'
import { DataTable, type Column } from '@/components/shared/data-table'
import { bursaryMinusText } from '@/lib/bursaries/format'
import { paymentMethods } from '@/lib/data/payments'
import { formatDate, naira } from '@/lib/format'
import { recordGroupPayment } from '@/lib/groups/actions'
import type { GroupDetail, GroupMember } from '@/lib/groups/types'
import { checkAllocations, distributeProportionally, methodValues, parseAmount, shareRemainder, sumAmounts } from '@/lib/group-payments'

type Step = 'review' | 'enter' | 'confirm'

const steps: [Step, string][] = [['review', 'Review'], ['enter', 'Enter payment'], ['confirm', 'Confirm']]

const showAmount = (amount: number) => (amount ? amount.toLocaleString('en-NG', { maximumFractionDigits: 2 }) : '0')

/** Everything this term's fees had taken off that is not the bursary. */
const otherDiscounts = (m: GroupMember) => Math.max(sumAmounts([m.standardFees, -m.bursaryDiscount, -m.fees]), 0)

const reviewColumns: Column<GroupMember>[] = [
  { key: 'student', header: 'Student', cell: m => <strong>{m.name}</strong> },
  { key: 'class', header: 'Class', cell: m => m.className ?? '—' },
  { key: 'original', header: 'Original fees', cell: m => naira(m.standardFees) },
  {
    key: 'bursary',
    header: 'Bursary discount',
    cell: m => (m.termBursary ? <span className="discount-text">-{naira(m.bursaryDiscount)} <small>({bursaryMinusText(m.termBursary)})</small></span> : '—'),
  },
  { key: 'other', header: 'Other discounts', cell: m => (otherDiscounts(m) ? <span className="discount-text">-{naira(otherDiscounts(m))}</span> : '—') },
  { key: 'paid', header: 'Already paid', cell: m => naira(m.paid) },
  { key: 'owing', header: 'Amount owing', cell: m => <strong>{naira(m.outstanding)}</strong> },
]

/** Review the group's bills, enter and share the money, then confirm. Each step fills the screen on phones. */
export function GroupPaymentForm({ group, today }: { group: GroupDetail; today: string }) {
  const router = useRouter()
  const members = group.members
  const balances = useMemo(() => members.map(m => m.outstanding), [members])

  const [step, setStep] = useState<Step>('review')
  const [totalText, setTotalText] = useState('')
  const [amountTexts, setAmountTexts] = useState<string[]>(() => members.map(() => ''))
  // Amounts typed by hand stay put; the rest of the total is shared between the others.
  const [typed, setTyped] = useState<boolean[]>(() => members.map(() => false))
  const [method, setMethod] = useState(paymentMethods[0])
  const [date, setDate] = useState(today)
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [showProblems, setShowProblems] = useState(false)
  const [pending, startTransition] = useTransition()
  // Reused while the details are unchanged, so retrying after a lost connection cannot pay twice.
  const request = useRef<{ key: string; id: string } | null>(null)

  const total = parseAmount(totalText)
  const amounts = amountTexts.map(text => (text.trim() === '' ? 0 : parseAmount(text)))
  const assigned = sumAmounts(amounts.map(a => a ?? 0))
  const problem = checkAllocations(total, amounts, balances)

  const goTo = (next: Step) => {
    setStep(next)
    setError('')
    window.scrollTo({ top: 0 })
  }

  /** Shares the whole total again, forgetting any amounts typed by hand. */
  const shareAll = (value: number | null) => {
    setTyped(members.map(() => false))
    setAmountTexts(value ? distributeProportionally(value, balances).map(showAmount) : members.map(() => ''))
  }
  const changeTotal = (text: string) => {
    setTotalText(text)
    shareAll(parseAmount(text))
    setError('')
  }
  const changeAmount = (index: number, text: string) => {
    const nextTyped = typed.map((t, i) => t || i === index)
    const nextTexts = amountTexts.map((value, i) => (i === index ? text : value))
    setTyped(nextTyped)
    if (total && nextTyped.some(t => !t)) {
      const nextAmounts = nextTexts.map(t => (t.trim() === '' ? 0 : parseAmount(t)))
      const shared = shareRemainder(total, balances, nextAmounts, nextTyped)
      setAmountTexts(nextTexts.map((value, i) => (nextTyped[i] ? value : showAmount(shared[i]))))
    } else {
      setAmountTexts(nextTexts)
    }
    setError('')
  }

  const problemText = (() => {
    if (!problem) return ''
    switch (problem.kind) {
      case 'total': return 'Enter the total amount received.'
      case 'too-high': return `This is more than the group owes. The most you can record is ${naira(group.totalOutstanding)}.`
      case 'invalid': return `Check the amount for ${members[problem.index].name}. Use numbers only.`
      case 'over-balance': return `${members[problem.index].name} only owes ${naira(balances[problem.index])}.`
      case 'mismatch': return problem.difference > 0 ? `${naira(problem.difference)} still needs to be shared out.` : `The students' amounts are ${naira(-problem.difference)} more than the total.`
    }
  })()

  const review = (event: React.FormEvent) => {
    event.preventDefault()
    setShowProblems(true)
    if (problem) return
    if (!date) return setError('Enter the payment date.')
    if (date > today) return setError('The payment date cannot be in the future.')
    goTo('confirm')
  }

  const submit = () => {
    const allocations = members.map((m, i) => ({ studentId: m.studentId, amount: String(amounts[i] ?? 0) }))
    const payload = { groupId: group.id, total: String(total), method: methodValues[method], date, transactionReference: reference, notes, allocations }
    const key = JSON.stringify(payload)
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() }
    const requestId = request.current.id

    setError('')
    startTransition(async () => {
      try {
        const result = await recordGroupPayment({ ...payload, requestId })
        if (!result.ok) return setError(result.error)
        router.push(`/dashboard/payments/group/${result.data}?new=1`)
      } catch {
        setError('We could not reach the server, so we cannot be sure this saved. Check your connection and press Confirm Payment again. It will not be recorded twice.')
      }
    })
  }

  const allocated = members.map((m, i) => ({ member: m, amount: amounts[i] ?? 0 })).filter(row => row.amount > 0)
  const confirmColumns: Column<(typeof allocated)[number]>[] = [
    { key: 'student', header: 'Student', cell: r => <strong>{r.member.name}</strong> },
    { key: 'class', header: 'Class', cell: r => r.member.className ?? '—' },
    { key: 'amount', header: 'Amount allocated', cell: r => <strong>{naira(r.amount)}</strong> },
    { key: 'before', header: 'Balance before', cell: r => naira(r.member.outstanding) },
    { key: 'after', header: 'Balance after', cell: r => naira(Math.max(sumAmounts([r.member.outstanding, -r.amount]), 0)) },
  ]

  const stepIndex = steps.findIndex(([value]) => value === step)

  return (
    <div className="group-pay">
      <ol className="pay-steps" aria-label="Steps">
        {steps.map(([value, label], index) => (
          <li key={value} className={index === stepIndex ? 'current' : index < stepIndex ? 'done' : undefined} aria-current={index === stepIndex ? 'step' : undefined}>
            <span>{index < stepIndex ? <Check aria-hidden="true" /> : index + 1}</span> {label}
          </li>
        ))}
      </ol>

      {step === 'review' && (
        <>
          <div className="group-total">
            <span>Total owed by {group.name}{group.period ? ` · ${group.period.term}, ${group.period.session}` : ''}</span>
            <strong>{naira(group.totalOutstanding)}</strong>
          </div>
          <Card title={`Students (${members.length})`} description="Check each student's fees before entering the payment.">
            <DataTable className="wrap-table" columns={reviewColumns} rows={members} getRowKey={m => m.studentId} />
          </Card>
          <div className="pay-submit">
            <button type="button" className="primary-button" onClick={() => goTo('enter')}>Continue to payment <ChevronRight /></button>
          </div>
        </>
      )}

      {step === 'enter' && (
        <form className="group-pay" onSubmit={review} noValidate>
          <Card className="pay-total-card">
            <label className="pay-total">
              Total amount received
              <span className="money-input large">
                <i>₦</i>
                <input inputMode="decimal" autoComplete="off" value={totalText} onChange={e => changeTotal(e.target.value)} placeholder="0" aria-describedby="pay-total-hint" autoFocus />
              </span>
            </label>
            <p id="pay-total-hint" className="field-hint">This group owes {naira(group.totalOutstanding)}. We share the amount between the students based on what each one owes. If you change one student&apos;s amount, the rest is shared between the others.</p>
          </Card>

          <Card
            title="Amount for each student"
            description="You can change any amount."
            action={<button type="button" className="secondary-button" onClick={() => shareAll(total)} disabled={!total}><Sparkles /> Share automatically</button>}
          >
            <ul className="allocation-list">
              {members.map((member, index) => {
                const inputId = `allocation-${member.studentId}`
                const after = Math.max(sumAmounts([member.outstanding, -(amounts[index] ?? 0)]), 0)
                return (
                  <li key={member.studentId}>
                    <div className="allocation-who">
                      <label htmlFor={inputId}><strong>{member.name}</strong></label>
                      <small>{member.className ?? 'No class this session'} · Owes {naira(member.outstanding)}</small>
                    </div>
                    {member.outstanding > 0 ? (
                      <div className="allocation-amount">
                        <span className="money-input">
                          <i>₦</i>
                          <input id={inputId} inputMode="decimal" autoComplete="off" value={amountTexts[index]} onChange={e => changeAmount(index, e.target.value)} placeholder="0" />
                        </span>
                        <small>{typed[index] ? 'Typed by you · ' : ''}Balance after: {naira(after)}</small>
                      </div>
                    ) : (
                      <span className="badge active-badge">Fully paid</span>
                    )}
                  </li>
                )
              })}
            </ul>
            <div className={`allocation-sum${problem?.kind === 'mismatch' ? ' is-off' : ''}`}>
              <span>Shared out</span>
              <strong>{naira(assigned)} of {naira(total ?? 0)}</strong>
            </div>
          </Card>

          <Card title="Payment details">
            <div className="form-grid group-form-grid">
              <label>
                Payment method
                <select value={method} onChange={e => setMethod(e.target.value)}>
                  {paymentMethods.map(m => <option key={m}>{m}</option>)}
                </select>
              </label>
              <label>
                Payment date
                <input type="date" value={date} max={today} onChange={e => setDate(e.target.value)} />
              </label>
              <label>
                Bank reference number (optional)
                <input value={reference} maxLength={120} onChange={e => setReference(e.target.value)} placeholder="From the bank alert or teller" />
              </label>
              <label>
                Note (optional)
                <input value={notes} maxLength={500} onChange={e => setNotes(e.target.value)} placeholder="Anything worth remembering" />
              </label>
            </div>
          </Card>

          {error && <p className="form-error" role="alert">{error}</p>}
          {showProblems && problem && <p className="form-error" role="alert">{problemText}</p>}
          {!showProblems && problem && problem.kind !== 'total' && <p className="field-hint" aria-live="polite">{problemText}</p>}

          <div className="pay-submit">
            <button type="button" className="secondary-button" onClick={() => goTo('review')}><ArrowLeft /> Back</button>
            <button type="submit" className="primary-button">Review payment <ChevronRight /></button>
          </div>
        </form>
      )}

      {step === 'confirm' && (
        <>
          <div className="group-total">
            <span>Total amount received</span>
            <strong>{naira(total ?? 0)}</strong>
          </div>
          <Card title="Payment details">
            <dl className="info-list">
              {([
                ['Group', group.name],
                ['Payment date', formatDate(date)],
                ['Payment method', method],
                ['Bank reference', reference.trim() || 'None'],
                ...(notes.trim() ? [['Note', notes.trim()]] : []),
              ] as [string, string][]).map(([label, value]) => (
                <div className="info-row" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card title="Breakdown by student">
            <DataTable
              className="wrap-table totals-inline"
              columns={confirmColumns}
              rows={allocated}
              getRowKey={r => r.member.studentId}
              footer={['Total', '', <strong key="total">{naira(total ?? 0)}</strong>, '', '']}
            />
          </Card>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="pay-submit">
            <button type="button" className="secondary-button" onClick={() => goTo('enter')} disabled={pending}><ArrowLeft /> Back</button>
            <button type="button" className="primary-button" onClick={submit} disabled={pending}>
              {pending ? <><Loader2 className="spin" /> Recording…</> : <><Check /> Confirm Payment</>}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
