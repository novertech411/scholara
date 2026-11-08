import { DataTable, type Column } from '@/components/shared/data-table'
import { StatusBadge } from '@/components/shared/status-badge'
import { EditAction, FeePanel } from '@/components/fee-structure/fee-panel'
import type { FeeCategoryRow } from '@/lib/fee-structure/types'

type Props = { categories: FeeCategoryRow[]; canEdit: boolean; onAdd: () => void; onEdit: (category: FeeCategoryRow) => void }

export function FeeCategoriesTab({ categories, canEdit, onAdd, onEdit }: Props) {
  const columns: Column<FeeCategoryRow>[] = [
    { key: 'name', header: 'Category Name', cell: c => <strong>{c.name}</strong> },
    { key: 'description', header: 'Description', cell: c => c.description || '—' },
    { key: 'status', header: 'Status', cell: c => <StatusBadge tone={c.active ? 'active' : 'inactive'}>{c.active ? 'Active' : 'Inactive'}</StatusBadge> },
    ...(canEdit ? [{ key: 'action', header: 'Action', cell: (c: FeeCategoryRow) => <EditAction onClick={() => onEdit(c)} /> }] : []),
  ]
  return (
    <FeePanel title="Fee Categories" description="Define the fee types your school charges." action={canEdit ? 'Add Fee Category' : undefined} onAction={onAdd}>
      <div className="info-strip">Inactive categories remain visible for historical records but cannot be assigned to new classes.</div>
      <DataTable variant="bordered" rows={categories} getRowKey={c => c.id} columns={columns} />
    </FeePanel>
  )
}
