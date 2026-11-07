'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Modal } from '@/components/shared/modal'
import { createGroup, updateGroup } from '@/lib/groups/actions'

type Props = {
  /** Omit to create a new group. */
  group?: { id: string; name: string; description: string | null }
  onClose: () => void
}

export function GroupFormModal({ group, onClose }: Props) {
  const router = useRouter()
  const [name, setName] = useState(group?.name ?? '')
  const [description, setDescription] = useState(group?.description ?? '')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('Enter a name for this group.')
      return
    }
    setError('')
    startTransition(async () => {
      if (group) {
        const result = await updateGroup(group.id, name, description)
        if (!result.ok) return setError(result.error)
        router.refresh()
        onClose()
      } else {
        const result = await createGroup(name, description)
        if (!result.ok) return setError(result.error)
        router.push(`/dashboard/groups/${result.data}`)
      }
    })
  }

  return (
    <Modal
      title={group ? 'Edit group' : 'Create a group'}
      description="A group is usually one family. Its students can then be paid for together."
      onClose={pending ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="secondary-button" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="submit" form="group-form" className="primary-button" disabled={pending}>
            {pending ? <><Loader2 className="spin" /> Saving…</> : group ? 'Save changes' : 'Create group'}
          </button>
        </>
      }
    >
      <form id="group-form" className="stacked-form" onSubmit={submit} noValidate>
        <label>
          Group name
          <input value={name} maxLength={120} onChange={e => setName(e.target.value)} placeholder="e.g. Okafor Family" autoFocus />
        </label>
        <label>
          Description (optional)
          <textarea value={description} maxLength={500} rows={3} onChange={e => setDescription(e.target.value)} placeholder="e.g. Children of Mr and Mrs Okafor" />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
    </Modal>
  )
}
