'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { GraduationCap, Pencil, Trash2 } from 'lucide-react'
import { BursaryPickerModal } from '@/components/bursaries/bursary-picker-modal'
import { BursaryTag } from '@/components/bursaries/bursary-tag'
import { Card } from '@/components/shared/card'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { assignStudentBursary, removeStudentBursary } from '@/lib/bursaries/actions'
import type { BursaryType } from '@/lib/bursaries/types'
import type { BursaryTag as Bursary, CurrentPeriod, TermBursary } from '@/lib/types'

type Props = {
  student: { id: string; name: string }
  bursary: Bursary | null
  group: { id: string; name: string } | null
  /** The current term's copy of the bursary, which can outlive a removed bursary until the term ends. */
  currentTermBursary: TermBursary | null
  current: CurrentPeriod
  types: BursaryType[]
  canAssign: boolean
  onNotice: (text: string) => void
}

export function StudentBursaryCard({ student, bursary, group, currentTermBursary, current, types, canAssign, onNotice }: Props) {
  const router = useRouter()
  const [dialog, setDialog] = useState<'pick' | 'remove' | null>(null)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const thisTerm = current ? `${current.term}, ${current.session}` : 'this term'

  const close = () => {
    setDialog(null)
    setError('')
  }

  const remove = () => {
    startTransition(async () => {
      try {
        const result = await removeStudentBursary(student.id)
        if (!result.ok) return setError(result.error)
        close()
        router.refresh()
        onNotice(result.data === 'group'
          ? `${student.name}'s own bursary was removed. They now have ${group?.name ?? 'their group'}'s bursary instead.`
          : `Bursary removed. ${student.name} keeps the discount for ${thisTerm} and pays full fees from next term.`)
      } catch {
        setError('We could not reach the server, so we cannot be sure this saved. Check your connection and try again.')
      }
    })
  }

  const fromGroup = bursary?.source === 'group'
  const endingThisTerm = !bursary && currentTermBursary

  return (
    <Card title="Bursary" className="bursary-card">
      <div className="bursary-current">
        {bursary ? (
          <>
            <BursaryTag bursary={bursary} />
            <p>
              {fromGroup ? <>Given to everyone in the group <Link prefetch={false} href={`/dashboard/groups/${group?.id}`}>{group?.name}</Link>. </> : null}
              Applies from {thisTerm} until it is removed.
            </p>
          </>
        ) : endingThisTerm ? (
          <p>No bursary from next term. {thisTerm} keeps the {currentTermBursary.name} discount.</p>
        ) : (
          <p>{student.name} has no bursary.</p>
        )}
      </div>

      {canAssign && (
        <div className="bursary-actions">
          <button type="button" className="secondary-button" onClick={() => setDialog('pick')}>
            {bursary ? <><Pencil /> Change Bursary</> : <><GraduationCap /> Assign Bursary</>}
          </button>
          {bursary && !fromGroup && (
            <button type="button" className="secondary-button danger-text" onClick={() => setDialog('remove')}><Trash2 /> Remove Bursary</button>
          )}
        </div>
      )}
      {canAssign && fromGroup && <p className="field-hint">To take this bursary away, remove it on the group&apos;s page. Changing it here gives {student.name} their own bursary instead.</p>}

      {dialog === 'pick' && (
        <BursaryPickerModal
          title={bursary ? 'Change bursary' : 'Assign a bursary'}
          description={`${student.name}'s fees change from ${thisTerm}. Payments already recorded are not affected.`}
          types={types}
          currentTypeId={bursary?.source === 'individual' ? bursary.typeId : undefined}
          onSave={typeId => assignStudentBursary(student.id, typeId)}
          onSaved={type => {
            close()
            router.refresh()
            onNotice(`${type.name} saved for ${student.name}. Their fees for ${thisTerm} are updated.`)
          }}
          onClose={close}
        />
      )}
      {dialog === 'remove' && bursary && (
        <ConfirmDialog
          title={`Remove ${bursary.name} from ${student.name}?`}
          description={group && !fromGroup
            ? `If ${group.name} has a bursary, ${student.name} goes back to that one. Otherwise the discount still applies to ${thisTerm} and full fees start next term.`
            : `The discount still applies to ${thisTerm}. From next term ${student.name} pays full fees. Past payments do not change.`}
          confirmLabel="Remove bursary"
          pendingLabel="Removing…"
          danger
          pending={pending}
          error={error}
          onConfirm={remove}
          onClose={close}
        />
      )}
    </Card>
  )
}
