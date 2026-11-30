'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { BursaryTag } from '@/components/bursaries/bursary-tag'
import { Modal } from '@/components/shared/modal'
import { saveBursaryType } from '@/lib/bursaries/actions'
import { bursaryColorPresets, bursarySummary } from '@/lib/bursaries/format'
import type { BursaryType, FeeItemOption } from '@/lib/bursaries/types'
import { parseAmount } from '@/lib/group-payments'
import type { BursaryAppliesTo, BursaryMode } from '@/lib/types'

type Props = {
  /** Omit to create a new type. */
  type?: BursaryType
  feeItems: FeeItemOption[]
  onClose: () => void
  onSaved: (name: string) => void
}

export function BursaryTypeModal({ type, feeItems, onClose, onSaved }: Props) {
  const router = useRouter()
  const [name, setName] = useState(type?.name ?? '')
  const [mode, setMode] = useState<BursaryMode>(type?.mode ?? 'percentage')
  const [value, setValue] = useState(type ? String(type.value) : '')
  const [appliesTo, setAppliesTo] = useState<BursaryAppliesTo>(type?.appliesTo ?? 'all_fees')
  const [itemIds, setItemIds] = useState<string[]>(type?.itemIds ?? [])
  const [color, setColor] = useState(type?.color ?? bursaryColorPresets[0])
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  // Inactive items are offered only if this type already covers them.
  const offered = feeItems.filter(f => f.active || itemIds.includes(f.id))
  const parsed = parseAmount(value.replace('%', ''))
  const preview = { name: name.trim() || 'Bursary name', mode, value: parsed ?? 0, color }

  const toggleItem = (id: string) => setItemIds(ids => (ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return setError('Enter a name for this bursary.')
    if (!parsed) return setError(mode === 'percentage' ? 'Enter the percentage off, for example 50.' : 'Enter the amount off, for example 15,000.')
    if (mode === 'percentage' && parsed > 100) return setError('A percentage discount cannot be more than 100%.')
    if (appliesTo === 'specific_items' && !itemIds.length) return setError('Choose at least one fee item for this bursary.')
    setError('')
    startTransition(async () => {
      try {
        const result = await saveBursaryType({ id: type?.id ?? '', name, mode, value: String(parsed), appliesTo, itemIds, color })
        if (!result.ok) return setError(result.error)
        router.refresh()
        onSaved(name.trim())
      } catch {
        setError('We could not reach the server, so we cannot be sure this saved. Check your connection and try again.')
      }
    })
  }

  return (
    <Modal
      title={type ? 'Edit bursary' : 'Create a bursary'}
      description={type
        ? 'Changes apply to the current term for everyone who has this bursary. Earlier terms keep what they had.'
        : 'A standing discount you can give to students or whole payment groups.'}
      onClose={pending ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="submit" form="bursary-form" className="primary-button" disabled={pending}>
            {pending ? <><Loader2 className="spin" /> Saving…</> : type ? 'Save changes' : 'Create bursary'}
          </button>
        </>
      }
    >
      <form id="bursary-form" className="bursary-form" onSubmit={submit} noValidate>
        <label>
          Name
          <input type="text" value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="e.g. Staff Child" autoFocus />
        </label>

        <fieldset>
          <legend>Type of discount</legend>
          <div className="choice-row">
            <label><input type="radio" name="mode" checked={mode === 'percentage'} onChange={() => setMode('percentage')} /> Percentage off</label>
            <label><input type="radio" name="mode" checked={mode === 'fixed'} onChange={() => setMode('fixed')} /> Fixed amount off</label>
          </div>
        </fieldset>

        <label>
          {mode === 'percentage' ? 'Percentage off' : 'Amount off'}
          <span className="money-input">
            {mode === 'fixed' && <i>₦</i>}
            <input inputMode="decimal" autoComplete="off" value={value} onChange={e => setValue(e.target.value)} placeholder={mode === 'percentage' ? 'e.g. 50' : 'e.g. 15,000'} />
            {mode === 'percentage' && <i className="suffix">%</i>}
          </span>
        </label>

        <fieldset>
          <legend>Which fees does it cover?</legend>
          <div className="choice-row">
            <label><input type="radio" name="applies" checked={appliesTo === 'all_fees'} onChange={() => setAppliesTo('all_fees')} /> All fees</label>
            <label><input type="radio" name="applies" checked={appliesTo === 'specific_items'} onChange={() => setAppliesTo('specific_items')} /> Only some fees</label>
          </div>
          {appliesTo === 'specific_items' && (
            offered.length ? (
              <div className="item-checks" role="group" aria-label="Fee items this bursary covers">
                {offered.map(item => (
                  <label key={item.id}>
                    <input type="checkbox" checked={itemIds.includes(item.id)} onChange={() => toggleItem(item.id)} />
                    <span>{item.name}{!item.active && <small> (inactive)</small>}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="field-hint">No fee items are set up yet. Add them in Fee Structure first.</p>
            )
          )}
        </fieldset>

        <fieldset>
          <legend>Tag colour</legend>
          <div className="swatches">
            {bursaryColorPresets.map(preset => (
              <button key={preset} type="button" style={{ background: preset }} aria-pressed={color === preset} aria-label={`Colour ${preset}`} onClick={() => setColor(preset)} />
            ))}
            <label>
              <input type="color" value={color} onChange={e => setColor(e.target.value)} /> Other colour
            </label>
          </div>
        </fieldset>

        <div className="tag-preview" aria-live="polite">
          Preview: <BursaryTag bursary={preview} />
          {parsed ? <span>{bursarySummary({ mode, value: parsed, appliesTo, itemNames: feeItems.filter(f => itemIds.includes(f.id)).map(f => f.name) })}</span> : null}
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}
