import Link from 'next/link'
import { DataTable, type Column } from '@/components/shared/data-table'
import { naira } from '@/lib/format'
import type { GroupSummary } from '@/lib/groups/types'

export function GroupTable({ groups, canPay = false }: { groups: GroupSummary[]; canPay?: boolean }) {
  const columns: Column<GroupSummary>[] = [
    {
      key: 'name',
      header: 'Group',
      cell: g => (
        <span className="group-name-cell">
          <strong>{g.name}</strong>
          {g.description && <small>{g.description}</small>}
        </span>
      ),
    },
    { key: 'members', header: 'Students', cell: g => g.memberCount },
    { key: 'outstanding', header: 'Total outstanding', cell: g => <strong>{naira(g.totalOutstanding)}</strong> },
    {
      key: 'action',
      header: '',
      cell: g => (
        <span className="row-actions">
          {canPay && g.totalOutstanding > 0 && <Link href={`/dashboard/groups/${g.id}/pay`} className="primary-button">Make Payment</Link>}
          <Link href={`/dashboard/groups/${g.id}`} className="view-button">View</Link>
        </span>
      ),
    },
  ]
  return <DataTable className="card wrap-table" columns={columns} rows={groups} getRowKey={g => g.id} />
}
