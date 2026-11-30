'use client'

import { useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { BursaryTag } from '@/components/bursaries/bursary-tag'
import { Modal } from '@/components/shared/modal'
import { bursarySummary } from '@/lib/bursaries/format'
import type { BursaryType } from '@/lib/bursaries/types'
import type { ActionResult } from '@/lib/groups/types'

type Props = {
  title: string
  description: string
  types: BursaryType[]
  /** The bursary held now, preselected. */
  currentTypeId?: string
  onSave: (typeId: string) => Promise<ActionResult<unknown>>
  /** Called after a successful save, with the type chosen. */
  onSaved: (type: BursaryType) => void
  onClose: () => void
}

/** Choose one bursary type from a list, for a student or a group. */
export function BursaryPickerModal({ title, description, types, currentTypeId, onSave, onSaved, onClose }: Props) {
  const [chosen, setChosen] = useState(currentTypeId ?? '')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const save = () => {
    if (!chosen) return setError('Choose a bursary.')
    if (chosen === currentTypeId) return onClose()
    setError('')
    startTransition(async () => {
      try {
        const result = await onSave(chosen)
        if (!result.ok) return setError(result.error)
        const type = types.find(t => t.id === chosen)
        if (type) onSaved(type)
      } catch {
        setError('We could not reach the server, so we cannot be sure this saved. Check your connection and try again.')
      }
    })
  }

  return (
    <Modal
      title={title}
      description={description}
      onClose={pending ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="button" className="primary-button" onClick={save} disabled={pending || !types.length}>
            {pending ? <><Loader2 className="spin" /> Saving…</> : 'Save bursary'}
          </button>
        </>
      }
    >
      {types.length ? (
        <ul className="bursary-picker" role="radiogroup" aria-label="Bursaries">
          {types.map(type => (
            <li key={type.id}>
              <label>
                <input type="radio" name="bursary-type" value={type.id} checked={chosen === type.id} onChange={() => { setChosen(type.id); setError('') }} />
                <span>
                  <BursaryTag bursary={type} />
                  <small>{bursarySummary(type)}{type.id === currentTypeId ? ' · current' : ''}</small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="picker-empty">No bursaries have been set up yet. A Super Admin can create them in Settings.</p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </Modal>
  )
}
