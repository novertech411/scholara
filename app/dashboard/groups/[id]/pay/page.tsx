import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { GroupPaymentForm } from '@/components/groups/group-payment-form'
import { PageHeading } from '@/components/shared/page-heading'
import { requireStaffOrDemo } from '@/lib/auth'
import { getGroup, isUuid } from '@/lib/groups/queries'
import { can } from '@/lib/permissions'
import '@/components/groups/groups.css'

export const metadata = { title: 'Group payment · Northbridge School Finance' }

export default async function GroupPayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const staff = await requireStaffOrDemo()
  if (!staff) redirect('/dashboard/groups')
  if (!isUuid(id)) notFound()
  if (!can(staff.role, 'makePayments')) redirect(`/dashboard/groups/${id}`)

  const group = await getGroup(staff.schoolId, id)
  if (!group) notFound()
  if (group.totalOutstanding <= 0) redirect(`/dashboard/groups/${id}`)

  // The school's date, not the server's, so early-morning payments are not rejected as "future".
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date())

  return (
    <section className="page-section">
      <Link href={`/dashboard/groups/${id}`} className="back-link"><ArrowLeft /> Back to {group.name}</Link>
      <PageHeading title={`Make a payment for ${group.name}`} description="Record money this family has already paid into the school's bank account." />
      <GroupPaymentForm group={group} today={today} />
    </section>
  )
}
