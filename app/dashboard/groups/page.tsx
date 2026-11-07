import { CreateGroupButton } from '@/components/groups/create-group-button'
import { GroupTable } from '@/components/groups/group-table'
import { GroupsSetupNotice } from '@/components/groups/groups-setup-notice'
import { Card } from '@/components/shared/card'
import { PageHeading } from '@/components/shared/page-heading'
import { requireStaffOrDemo } from '@/lib/auth'
import { listGroups } from '@/lib/groups/queries'
import { can } from '@/lib/permissions'
import '@/components/groups/groups.css'

export const metadata = { title: 'Groups · Northbridge School Finance' }

export default async function GroupsPage() {
  const staff = await requireStaffOrDemo()
  if (!staff) return <section className="page-section"><PageHeading title="Payment groups" description="Pay for several students together, such as children from one family." /><GroupsSetupNotice /></section>

  const { period, groups } = await listGroups(staff.schoolId)
  const canCreate = can(staff.role, 'createGroups')

  return (
    <section className="page-section">
      <PageHeading
        title="Payment groups"
        description={`Pay for several students together, such as children from one family.${period ? ` Balances are for ${period.term}, ${period.session}.` : ''}`}
        actions={canCreate ? <CreateGroupButton /> : undefined}
      />
      {groups.length ? (
        <GroupTable groups={groups} canPay={can(staff.role, 'makePayments')} />
      ) : (
        <Card><p className="picker-empty">No groups yet.{canCreate ? ' Use Create Group to add the first one.' : ' A Super Admin can create the first one.'}</p></Card>
      )}
    </section>
  )
}
