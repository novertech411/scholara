'use client'

import { useState } from 'react'
import { DataTable, type Column } from '@/components/shared/data-table'
import { EditAction, FeePanel } from '@/components/fee-structure/fee-panel'
import type { ClassRow, FeeAssignmentRow, FeeCategoryRow } from '@/lib/fee-structure/types'
import { nairaOrDash } from '@/lib/format'

type Props = {
  classes: ClassRow[]
  /** The term being shown, and every term to choose from. */
  termId: string
  termOptions: { id: string; label: string }[]
  onTermChange: (termId: string) => void
  activeCategories: FeeCategoryRow[]
  assignments: FeeAssignmentRow[]
  canEdit: boolean
  onAssign: (classId: string) => void
  onCopy: () => void
}

export function ClassFeesTab({ classes, termId, termOptions, onTermChange, activeCategories, assignments, canEdit, onAssign, onCopy }: Props) {
  const [classFilter, setClassFilter] = useState('')
  const amountFor = (classId: string, categoryId: string) => assignments.find(a => a.classId === classId && a.categoryId === categoryId && a.termId === termId)?.amount ?? 0
  const totalFor = (classId: string) => assignments.filter(a => a.classId === classId && a.termId === termId).reduce((sum, a) => sum + a.amount, 0)

  const columns: Column<ClassRow>[] = [
    { key: 'class', header: 'Class', cell: c => <strong>{c.name}</strong> },
    ...activeCategories.map(category => ({
      key: category.id,
      header: category.name.replace(' Fee', ''),
      cell: (c: ClassRow) => nairaOrDash(amountFor(c.id, category.id)),
    })),
    { key: 'total', header: 'Total', cell: c => <strong>{nairaOrDash(totalFor(c.id))}</strong> },
    ...(canEdit ? [{ key: 'action', header: 'Action', cell: (c: ClassRow) => <EditAction onClick={() => onAssign(c.id)} /> }] : []),
  ]

  const shown = classFilter ? classes.filter(c => c.id === classFilter) : classes

  return (
    <FeePanel title="Class Fees" description={`Amounts assigned for ${termOptions.find(t => t.id === termId)?.label ?? 'this term'}.`} action={canEdit ? 'Assign Fees' : undefined} onAction={() => onAssign(classes[0]?.id ?? '')}>
      <div className="fee-toolbar">
        <label>
          Session and term
          <select value={termId} onChange={e => onTermChange(e.target.value)}>
            {termOptions.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
        <label>
          Class filter
          <select value={classFilter} onChange={e => setClassFilter(e.target.value)}>
            <option value="">All classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {canEdit && <button className="secondary-action" onClick={onCopy}>Copy Fees</button>}
      </div>
      <DataTable variant="bordered" columns={columns} rows={shown} getRowKey={c => c.id} />
    </FeePanel>
  )
}
