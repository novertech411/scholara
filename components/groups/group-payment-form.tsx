'use client'

import { useMemo, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles } from 'lucide-react'
import { Card } from '@/components/shared/card'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { formatDate, naira } from '@/lib/format'
import { paymentMethods } from '@/lib/data/payments'
import { recordGroupPayment } from '@/lib/groups/actions'
import type { GroupDetail } from '@/lib/groups/types'
import { checkAllocations, distributeProportionally, methodValues, parseAmount, sumAmounts } from '@/lib/group-payments'

const showAmount = (amount: number) => (amount ? amount.toLocaleString('en-NG', { maximumFractionDigits: 2 }) : '0')

export function GroupPaymentForm({ group, today }: { group: GroupDetail; today: string }) {
  const router = useRouter()
  const members = group.members
  const balances = useMemo(() => members.map(m => m.outstanding), [members])

  const [totalText, setTotalText] = useState('')
  const [amountTexts, setAmountTexts] = useState<string[]>(() => members.map(() => ''))
  const [method, setMethod] = useState(paymentMethods[0])
  const [date, setDate] = useState(today)
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [showProblems, setShowProblems] = useState(false)
  const [pending, startTransition] = useTransition()
  // Reused while the details are unchanged, so retrying after a lost connection cannot pay twice.
  const request = useRef<{ key: string; id: string } | null>(null)

  const total = parseAmount(totalText)
  const amounts = amountTexts.map(text => (text.trim() === '' ? 0 : parseAmount(text)))
  const assigned = sumAmounts(amounts.map(a => a ?? 0))
  const problem = checkAllocations(total, amounts, balances)

  const share = (value: number | null) => {
    setAmountTexts(value ? distributeProportionally(value, balances).map(showAmount) : members.map(() => ''))
  }
  const changeTotal = (text: string) => {
    setTotalText(text)
    share(parseAmount(text))
    setError('')
  }
  const changeAmount = (index: number, text: string) => {
    setAmountTexts(current => current.map((value, i) => (i === index ? text : value)))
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

  const openConfirm = (event: React.FormEvent) => {
    event.preventDefault()
    setShowProblems(true)
    if (problem) return
    if (!date) return setError('Enter the payment date.')
    if (date > today) return setError('The payment date cannot be in the future.')
    setError('')
    setConfirming(true)
  }

  const submit = () => {
    const allocations = members.map((m, i) => ({ studentId: m.studentId, amount: String(amounts[i] ?? 0) }))
    const payload = { groupId: group.id, total: String(total), method: methodValues[method], date, transactionReference: reference, notes, allocations }
    const key = JSON.stringify(payload)
    if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() }
    const requestId = request.current.id

    startTransition(async () => {
      try {
        const result = await recordGroupPayment({ ...payload, requestId })
        if (!result.ok) return setError(result.error)
        router.push(`/dashboard/payments/group/${result.data}?new=1`)
      } catch {
        setError('We could not reach the server, so we cannot be sure this saved. Check your connection and press Record payment again. It will not be recorded twice.')
      }
    })
  }

  const allocated = members.map((m, i) => ({ member: m, amount: amounts[i] ?? 0 })).filter(row => row.amount > 0)

  return (
    <form className="group-pay" onSubmit={openConfirm} noValidate>
      <Card className="pay-total-card">
        <label className="pay-total">
          Total amount received
          <span className="money-input large">
            <i>₦</i>
            <input inputMode="decimal" autoComplete="off" value={totalText} onChange={e => changeTotal(e.target.value)} placeholder="0" aria-describedby="pay-total-hint" />
          </span>
        </label>
        <p id="pay-total-hint" className="field-hint">This group owes {naira(group.totalOutstanding)}{group.period ? ` for ${group.period.term}, ${group.period.session}` : ''}. We share the amount between the students based on what each one owes.</p>
      </Card>

      <Card
        title="Amount for each student"
        description="You can change any amount."
        action={<button type="button" className="secondary-button" onClick={() => share(total)} disabled={!total}><Sparkles /> Share automatically</button>}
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
                    <small>Balance after: {naira(after)}</small>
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
            Bank reference (optional)
            <input value={reference} maxLength={120} onChange={e => setReference(e.target.value)} placeholder="From the bank alert or teller" />
          </label>
          <label>
            Note (optional)
            <input value={notes} maxLength={500} onChange={e => setNotes(e.target.value)} placeholder="Anything worth remembering" />
          </label>
        </div>
      </Card>

      {!confirming && error && <p className="form-error" role="alert">{error}</p>}
      {showProblems && problem && <p className="form-error" role="alert">{problemText}</p>}
      {!showProblems && problem && problem.kind !== 'total' && <p className="field-hint" aria-live="polite">{problemText}</p>}

      <div className="pay-submit">
        <button type="submit" className="primary-button">Review payment</button>
      </div>

      {confirming && (
        <ConfirmDialog
          title={`Record ${naira(total ?? 0)}?`}
          description={`${group.name} · ${method} · ${formatDate(date)}`}
          confirmLabel="Record payment"
          pendingLabel="Recording…"
          pending={pending}
          error={error}
          onConfirm={submit}
          onClose={() => { setConfirming(false); setError('') }}
        >
          <ul className="confirm-breakdown">
            {allocated.map(({ member, amount }) => (
              <li key={member.studentId}><span>{member.name}</span><strong>{naira(amount)}</strong></li>
            ))}
          </ul>
        </ConfirmDialog>
      )}
    </form>
  )
}
