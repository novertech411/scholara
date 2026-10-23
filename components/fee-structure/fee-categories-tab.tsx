import { DataTable } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { EditAction, FeePanel } from '@/components/fee-structure/fee-panel'
import type { FeeCategory } from '@/lib/types'

type Props = { categories: FeeCategory[]; onAdd: () => void; onEdit: (category: FeeCategory) => void }

export function FeeCategoriesTab({ categories, onAdd, onEdit }: Props) {
  return (
    <FeePanel title="Fee Categories" description="Define the fee types your school charges." action="Add Fee Category" onAction={onAdd}>
      <div className="info-strip">Inactive categories remain visible for historical records but cannot be assigned to new classes.</div>
      <DataTable
        variant="bordered"
        rows={categories}
        getRowKey={c => c.id}
        columns={[
          { key: 'name', header: 'Category Name', cell: c => <strong>{c.name}</strong> },
          { key: 'description', header: 'Description', cell: c => c.description },
          { key: 'status', header: 'Status', cell: c => <StatusBadge tone={c.active ? 'active' : 'inactive'}>{c.active ? 'Active' : 'Inactive'}</StatusBadge> },
          { key: 'action', header: 'Action', cell: c => <EditAction onClick={() => onEdit(c)} /> },
        ]}
      />
    </FeePanel>
  )
}
