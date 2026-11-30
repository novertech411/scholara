import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { GroupDetailView } from '@/components/groups/group-detail-view'
import { requireStaffOrDemo } from '@/lib/auth'
import { listBursaryTypes } from '@/lib/bursaries/queries'
import { getGroup, isUuid, listAvailableStudents } from '@/lib/groups/queries'
import { can } from '@/lib/permissions'
import '@/components/groups/groups.css'
import '@/components/bursaries/bursaries.css'

export const metadata = { title: 'Group · Northbridge School Finance' }

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const staff = await requireStaffOrDemo()
  if (!staff) redirect('/dashboard/groups')
  if (!isUuid(id)) notFound()

  const canManageMembers = can(staff.role, 'manageMembers')
  const canEdit = can(staff.role, 'editGroups')
  const [group, available, bursaryTypes] = await Promise.all([
    getGroup(staff.schoolId, id),
    canManageMembers ? listAvailableStudents(staff.schoolId) : [],
    canEdit ? listBursaryTypes(staff.schoolId) : [],
  ])
  if (!group) notFound()

  return (
    <section className="page-section">
      <Link href="/dashboard/groups" className="back-link"><ArrowLeft /> Back to Groups</Link>
      <GroupDetailView
        group={group}
        available={available}
        bursaryTypes={bursaryTypes}
        abilities={{ canEdit, canDelete: can(staff.role, 'deleteGroups'), canManageMembers, canPay: can(staff.role, 'makePayments') }}
      />
    </section>
  )
}
