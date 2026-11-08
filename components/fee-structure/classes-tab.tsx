import { DataTable, type Column } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { EditAction, FeePanel } from '@/components/fee-structure/fee-panel'
import { levelLabels, type ClassRow } from '@/lib/fee-structure/types'

type Props = { classes: ClassRow[]; canEdit: boolean; onAdd: () => void; onEdit: (schoolClass: ClassRow) => void }

export function ClassesTab({ classes, canEdit, onAdd, onEdit }: Props) {
  const columns: Column<ClassRow>[] = [
    { key: 'name', header: 'Class Name', cell: c => <strong>{c.name}</strong> },
    { key: 'code', header: 'Short Code', cell: c => c.code },
    { key: 'level', header: 'Level', cell: c => levelLabels[c.level] },
    { key: 'students', header: 'Students', cell: c => c.students },
    { key: 'status', header: 'Status', cell: c => <StatusBadge tone={c.active ? 'active' : 'inactive'}>{c.active ? 'Active' : 'Inactive'}</StatusBadge> },
    ...(canEdit ? [{ key: 'action', header: 'Action', cell: (c: ClassRow) => <EditAction onClick={() => onEdit(c)} /> }] : []),
  ]
  return (
    <FeePanel title="Classes" description="Manage the classes available for enrollment and fee assignment." action={canEdit ? 'Add Class' : undefined} onAction={onAdd}>
      <DataTable variant="bordered" rows={classes} getRowKey={c => c.id} columns={columns} />
    </FeePanel>
  )
}
