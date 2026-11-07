'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Pencil, Plus, Trash2, UserMinus, WalletCards } from 'lucide-react'
import { AddStudentModal } from '@/components/groups/add-student-modal'
import { GroupFormModal } from '@/components/groups/group-form-modal'
import { GroupPaymentTable } from '@/components/groups/group-payment-table'
import { Card } from '@/components/shared/card'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { DataTable, type Column } from '@/components/shared/data-table'
import { PersonCell } from '@/components/shared/person-cell'
import { naira } from '@/lib/format'
import { deleteGroup, removeGroupMember } from '@/lib/groups/actions'
import type { AvailableStudent, GroupDetail, GroupMember } from '@/lib/groups/types'

export type GroupAbilities = { canEdit: boolean; canDelete: boolean; canManageMembers: boolean; canPay: boolean }

type Props = { group: GroupDetail; available: AvailableStudent[]; abilities: GroupAbilities }

export function GroupDetailView({ group, available, abilities }: Props) {
  const router = useRouter()
  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null)
  const [removing, setRemoving] = useState<GroupMember | null>(null)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const closeDialogs = () => {
    setModal(null)
    setRemoving(null)
    setError('')
  }

  const confirmRemove = () => {
    if (!removing) return
    startTransition(async () => {
      const result = await removeGroupMember(group.id, removing.studentId)
      if (!result.ok) return setError(result.error)
      router.refresh()
      closeDialogs()
    })
  }

  const confirmDelete = () => {
    startTransition(async () => {
      const result = await deleteGroup(group.id)
      if (!result.ok) return setError(result.error)
      router.push('/dashboard/groups')
    })
  }

  const columns: Column<GroupMember>[] = [
    { key: 'student', header: 'Student', cell: m => <PersonCell name={m.name} detail={m.admission} bold /> },
    { key: 'class', header: 'Class', cell: m => m.className ?? '—' },
    { key: 'fees', header: 'Term fees', cell: m => naira(m.fees) },
    { key: 'paid', header: 'Paid', cell: m => naira(m.paid) },
    { key: 'outstanding', header: 'Outstanding', cell: m => <strong>{naira(m.outstanding)}</strong> },
    ...(abilities.canManageMembers
      ? [{
          key: 'action',
          header: '',
          cell: (m: GroupMember) => (
            <button type="button" className="secondary-button" onClick={() => setRemoving(m)} aria-label={`Remove ${m.name} from this group`}>
              <UserMinus /> Remove
            </button>
          ),
        }]
      : []),
  ]

  const canPayNow = abilities.canPay && group.totalOutstanding > 0

  return (
    <>
      <div className="group-header">
        <div>
          <h2>{group.name}</h2>
          {group.description && <p>{group.description}</p>}
        </div>
        <div className="group-actions">
          {canPayNow && <Link href={`/dashboard/groups/${group.id}/pay`} className="primary-button"><WalletCards /> Make Payment</Link>}
          {abilities.canManageMembers && <button className="secondary-button" onClick={() => setModal('add')}><Plus /> Add Student</button>}
          {abilities.canEdit && <button className="secondary-button" onClick={() => setModal('edit')}><Pencil /> Edit</button>}
          {abilities.canDelete && <button className="secondary-button danger-text" onClick={() => setModal('delete')}><Trash2 /> Delete</button>}
        </div>
      </div>

      <div className="group-total">
        <span>Total group balance{group.period ? ` · ${group.period.term}, ${group.period.session}` : ''}</span>
        <strong>{naira(group.totalOutstanding)}</strong>
      </div>

      <Card title={`Students (${group.members.length})`} className="group-section">
        {group.members.length ? (
          <DataTable columns={columns} rows={group.members} getRowKey={m => m.studentId} />
        ) : (
          <p className="picker-empty">No students in this group yet.{abilities.canManageMembers ? ' Use Add Student to add the first one.' : ''}</p>
        )}
      </Card>

      <h3 className="group-subheading">Payment history</h3>
      {group.payments.length ? <GroupPaymentTable payments={group.payments} hideGroup /> : <Card><p className="picker-empty">No group payments recorded yet.</p></Card>}

      {modal === 'add' && <AddStudentModal groupId={group.id} students={available} onClose={closeDialogs} />}
      {modal === 'edit' && <GroupFormModal group={group} onClose={closeDialogs} />}
      {modal === 'delete' && (
        <ConfirmDialog
          title={`Delete ${group.name}?`}
          description="The students stay in the school and past receipts are kept. The group itself cannot be brought back."
          confirmLabel="Delete group"
          pendingLabel="Deleting…"
          danger
          pending={pending}
          error={error}
          onConfirm={confirmDelete}
          onClose={closeDialogs}
        />
      )}
      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.name}?`}
          description={`${removing.name} will leave ${group.name}. Their balance and past payments do not change.`}
          confirmLabel="Remove student"
          pendingLabel="Removing…"
          danger
          pending={pending}
          error={error}
          onConfirm={confirmRemove}
          onClose={closeDialogs}
        />
      )}
    </>
  )
}
