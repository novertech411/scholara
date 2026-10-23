import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { EditAction, FeePanel } from '@/components/fee-structure/fee-panel'
import type { SchoolClass } from '@/lib/types'

export function ClassesTab({ classes, onAdd }: { classes: SchoolClass[]; onAdd: () => void }) {
  return (
    <FeePanel title="Classes" description="Manage the classes available for enrollment and fee assignment." action="Add Class" onAction={onAdd}>
      <DataTable
        variant="bordered"
        rows={classes}
        getRowKey={c => c.id}
        columns={[
          { key: 'name', header: 'Class Name', cell: c => <strong>{c.name}</strong> },
          { key: 'code', header: 'Short Code', cell: c => c.code },
          { key: 'level', header: 'Level', cell: c => c.level },
          { key: 'students', header: 'Students', cell: c => c.students },
          { key: 'status', header: 'Status', cell: () => <StatusBadge tone="active">Active</StatusBadge> },
          { key: 'action', header: 'Action', cell: () => <EditAction /> },
        ]}
      />
    </FeePanel>
  )
}
