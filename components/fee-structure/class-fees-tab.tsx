import { DataTable, type Column } from '@/components/shared/data-table'
import { EditAction, FeePanel } from '@/components/fee-structure/fee-panel'
import { classFeeAssignments } from '@/lib/data/fee-structure'
import { nairaOrDash } from '@/lib/format'
import type { FeeCategory, SchoolClass } from '@/lib/types'

type Props = {
  classes: SchoolClass[]
  session: string
  term: string
  activeCategories: FeeCategory[]
  onAssign: (className: string) => void
  onCopy: () => void
}

export function ClassFeesTab({ classes, session, term, activeCategories, onAssign, onCopy }: Props) {
  const amountsFor = (c: SchoolClass) => classFeeAssignments[c.name] ?? []
  const columns: Column<SchoolClass>[] = [
    { key: 'class', header: 'Class', cell: c => <strong>{c.name}</strong> },
    ...activeCategories.map((category, i) => ({
      key: category.name,
      header: category.name.replace(' Fee', ''),
      cell: (c: SchoolClass) => nairaOrDash(amountsFor(c)[i] || 0),
    })),
    { key: 'total', header: 'Total', cell: c => <strong>{nairaOrDash(amountsFor(c).reduce((a, b) => a + b, 0))}</strong> },
    { key: 'action', header: 'Action', cell: c => <EditAction onClick={() => onAssign(c.name)} /> },
  ]

  return (
    <FeePanel title="Class Fees" description={`Amounts assigned for ${session} — ${term}.`} action="Assign Fees" onAction={() => onAssign(classes[0]?.name ?? '')}>
      <div className="fee-toolbar">
        <label>
          Class filter
          <select>
            <option>All classes</option>
            {classes.map(c => <option key={c.name}>{c.name}</option>)}
          </select>
        </label>
        <button className="secondary-action" onClick={onCopy}>Copy Fees</button>
      </div>
      <DataTable variant="bordered" columns={columns} rows={classes} getRowKey={c => c.id} />
    </FeePanel>
  )
}
