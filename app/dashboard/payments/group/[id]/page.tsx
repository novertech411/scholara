import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { GroupReceiptView } from '@/components/groups/group-receipt-view'
import { requireStaffOrDemo } from '@/lib/auth'
import { getGroupReceipt, isUuid } from '@/lib/groups/queries'
import '@/components/students/student-profile.css'
import '@/components/payments/payment-detail.css'
import '@/components/groups/groups.css'

export const metadata = { title: 'Group receipt · Northbridge School Finance' }

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }

export default async function GroupReceiptPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const staff = await requireStaffOrDemo()
  if (!staff) redirect('/dashboard/payments')
  if (!isUuid(id)) notFound()

  const receipt = await getGroupReceipt(staff.schoolId, id)
  if (!receipt) notFound()

  return (
    <section className="page-section">
      <Link href="/dashboard/payments?tab=group" className="back-link"><ArrowLeft /> Back to Group Payments</Link>
      <GroupReceiptView receipt={receipt} justRecorded={query.new === '1'} />
    </section>
  )
}
