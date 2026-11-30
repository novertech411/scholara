'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { BursaryTag } from '@/components/bursaries/bursary-tag'
import { BursaryTypeModal } from '@/components/bursaries/bursary-type-modal'
import { Card } from '@/components/shared/card'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { DataTable, type Column } from '@/components/shared/data-table'
import { Modal } from '@/components/shared/modal'
import { deleteBursaryType } from '@/lib/bursaries/actions'
import { bursarySummary } from '@/lib/bursaries/format'
import type { BursaryType, FeeItemOption } from '@/lib/bursaries/types'

type Props = { types: BursaryType[]; feeItems: FeeItemOption[]; canManage: boolean }

const usage = (type: BursaryType) => {
  const students = `${type.studentCount} ${type.studentCount === 1 ? 'student' : 'students'}`
  return type.groupCount ? `${students}, ${type.groupCount} ${type.groupCount === 1 ? 'group' : 'groups'}` : students
}

/** Settings → Bursaries. Everyone can see the list; only Super Admins change it. */
export function BursarySettings({ types, feeItems, canManage }: Props) {
  const router = useRouter()
  const [editing, setEditing] = useState<BursaryType | 'new' | null>(null)
  const [deleting, setDeleting] = useState<BursaryType | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, startTransition] = useTransition()
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  const showNotice = (text: string) => {
    setNotice(text)
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setNotice(''), 5000)
  }

  const close = () => {
    setDeleting(null)
    setError('')
  }

  const confirmDelete = () => {
    if (!deleting) return
    startTransition(async () => {
      const result = await deleteBursaryType(deleting.id)
      if (!result.ok) return setError(result.error)
      router.refresh()
      showNotice(`${deleting.name} was deleted.`)
      close()
    })
  }

  const columns: Column<BursaryType>[] = [
    { key: 'tag', header: 'Bursary', cell: t => <BursaryTag bursary={t} /> },
    { key: 'discount', header: 'Discount', cell: t => bursarySummary(t) },
    { key: 'usage', header: 'Assigned to', cell: usage },
    ...(canManage
      ? [{
          key: 'actions',
          header: '',
          cell: (t: BursaryType) => (
            <span className="row-actions">
              <button type="button" className="secondary-button" onClick={() => setEditing(t)} aria-label={`Edit ${t.name}`}><Pencil /> Edit</button>
              <button type="button" className="secondary-button danger-text" onClick={() => setDeleting(t)} aria-label={`Delete ${t.name}`}><Trash2 /> Delete</button>
            </span>
          ),
        }]
      : []),
  ]

  const inUse = deleting && (deleting.studentCount > 0 || deleting.groupCount > 0)

  return (
    <>
      {notice && <div className="profile-notice" role="status"><Check /> {notice}</div>}
      <Card
        className="bursary-settings"
        title="Bursaries"
        description="Standing discounts, such as for staff children or scholarships. Give them to students on their profile, or to a whole payment group."
        action={canManage ? <button type="button" className="primary-button" onClick={() => setEditing('new')}><Plus /> Create Bursary Type</button> : undefined}
      >
        {types.length ? (
          <DataTable className="bursary-table wrap-table" columns={columns} rows={types} getRowKey={t => t.id} />
        ) : (
          <p className="picker-empty">No bursaries yet.{canManage ? ' Use Create Bursary Type to add the first one.' : ''}</p>
        )}
      </Card>

      {editing && (
        <BursaryTypeModal
          type={editing === 'new' ? undefined : editing}
          feeItems={feeItems}
          onClose={() => setEditing(null)}
          onSaved={name => {
            setEditing(null)
            showNotice(`${name} was saved.`)
          }}
        />
      )}

      {deleting && inUse && (
        <Modal
          title={`${deleting.name} is still in use`}
          description={`It is given to ${usage(deleting)}. Give them a different bursary, or remove it from them, before deleting it.`}
          onClose={close}
          footer={<button type="button" className="primary-button" onClick={close}>OK</button>}
        />
      )}
      {deleting && !inUse && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          description="Nobody has this bursary now. Terms already billed keep their discount. This cannot be undone."
          confirmLabel="Delete bursary"
          pendingLabel="Deleting…"
          danger
          pending={pending}
          error={error}
          onConfirm={confirmDelete}
          onClose={close}
        />
      )}
    </>
  )
}
