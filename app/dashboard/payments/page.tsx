import { Suspense } from 'react'
import { GroupPaymentTable } from '@/components/groups/group-payment-table'
import { GroupTable } from '@/components/groups/group-table'
import { GroupsSetupNotice } from '@/components/groups/groups-setup-notice'
import { PaymentTable } from '@/components/payments/payment-table'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'
import { Card } from '@/components/shared/card'
import { PageHeading } from '@/components/shared/page-heading'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { Pagination } from '@/components/shared/pagination'
import { Tabs } from '@/components/shared/tabs'
import { requireStaffOrDemo, type StaffUser } from '@/lib/auth'
import { listGroupPayments, listGroups } from '@/lib/groups/queries'
import { listDemoPayments } from '@/lib/payments/demo'
import { listPayments } from '@/lib/payments/queries'
import { can, staffCan } from '@/lib/permissions'
import '@/components/students/student-profile.css'
import '@/components/groups/groups.css'

async function GroupPanel({ staff }: { staff: StaffUser | null }) {
  if (!staff) return <GroupsSetupNotice />

  // A problem with groups must not take the Individual tab down with it.
  let data
  try {
    const [{ groups }, history] = await Promise.all([listGroups(staff.schoolId), listGroupPayments(staff.schoolId)])
    data = { groups, history }
  } catch (error) {
    console.error(error)
    return <Card><p className="form-error" role="alert">Group payments could not be loaded. Please reload the page. If this continues, ask your administrator to check the database setup.</p></Card>
  }

  return (
    <>
      <h3 className="group-subheading first">Groups</h3>
      {data.groups.length ? (
        <GroupTable groups={data.groups} canPay={can(staff.role, 'makePayments')} />
      ) : (
        <Card><p className="picker-empty">No groups yet. They are set up on the Groups page.</p></Card>
      )}
      <h3 className="group-subheading">Group payment history</h3>
      {data.history.length ? <GroupPaymentTable payments={data.history} /> : <Card><p className="picker-empty">No group payments recorded yet.</p></Card>}
    </>
  )
}

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  const [{ tab, page: pageText }, staff] = await Promise.all([searchParams, requireStaffOrDemo()])
  const page = Math.max(Number.parseInt(pageText ?? '', 10) || 1, 1)
  const payments = staff ? await listPayments(staff.schoolId, page) : listDemoPayments(page)

  return (
    <section className="page-section">
      <PageHeading title="Payments" description="Every fee payment recorded by your team." />
      <Tabs
        label="Payment type"
        defaultValue={tab === 'group' ? 'group' : 'individual'}
        items={[
          {
            value: 'individual',
            label: 'Individual',
            content: (
              <>
                {staffCan(staff, 'recordPayments') && <div className="tab-actions"><RecordPaymentButton /></div>}
                {payments.rows.length ? <PaymentTable payments={payments.rows} /> : <Card><p className="picker-empty">No payments recorded yet.</p></Card>}
                <Pagination page={payments.page} pageSize={payments.pageSize} total={payments.total} href={p => `/dashboard/payments?page=${p}`} />
              </>
            ),
          },
          { value: 'group', label: 'Group', content: <Suspense fallback={<PageSkeleton rows={4} />}><GroupPanel staff={staff} /></Suspense> },
        ]}
      />
    </section>
  )
}
