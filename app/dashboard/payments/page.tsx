import { Suspense } from 'react'
import { GroupPaymentTable } from '@/components/groups/group-payment-table'
import { GroupTable } from '@/components/groups/group-table'
import { GroupsSetupNotice } from '@/components/groups/groups-setup-notice'
import { PaymentsView } from '@/components/payments/payments-view'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'
import { Card } from '@/components/shared/card'
import { PageHeading } from '@/components/shared/page-heading'
import { PageSkeleton } from '@/components/shared/page-skeleton'
import { Tabs } from '@/components/shared/tabs'
import { requireStaffOrDemo, type StaffUser } from '@/lib/auth'
import { getDemoBursaryTypes, listBursaryTypes } from '@/lib/bursaries/queries'
import { listGroupPayments, listGroups } from '@/lib/groups/queries'
import { listDemoPayments } from '@/lib/payments/demo'
import { listPayments } from '@/lib/payments/queries'
import { readPaymentFilters } from '@/lib/payments/types'
import { getDemoPeriods, getPeriods } from '@/lib/periods'
import { can, staffCan } from '@/lib/permissions'
import { demoClassOptions } from '@/lib/students/demo'
import { listClassOptions } from '@/lib/students/queries'
import type { Periods } from '@/lib/types'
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

/** Newest session first, each followed by its terms. */
const periodOptions = ({ sessions }: Periods) =>
  [...sessions].reverse().filter(s => s.status !== 'Upcoming').flatMap(s => [
    { value: `s:${s.id}`, label: `${s.name}, all terms` },
    ...s.terms.map(t => ({ value: `t:${t.id}`, label: `${t.name}, ${s.name}` })),
  ])

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [params, staff] = await Promise.all([searchParams, requireStaffOrDemo()])
  const filters = readPaymentFilters(params)
  const [payments, classes, bursaryTypes, periods] = staff
    ? await Promise.all([listPayments(staff.schoolId, filters), listClassOptions(staff.schoolId), listBursaryTypes(staff.schoolId), getPeriods(staff.schoolId)])
    : [listDemoPayments(filters), demoClassOptions, getDemoBursaryTypes(), getDemoPeriods()]

  return (
    <section className="page-section">
      <PageHeading title="Payments" description="Every fee payment recorded by your team." />
      <Tabs
        label="Payment type"
        defaultValue={params.tab === 'group' ? 'group' : 'individual'}
        items={[
          {
            value: 'individual',
            label: 'Individual',
            content: (
              <>
                {staffCan(staff, 'recordPayments') && <div className="tab-actions"><RecordPaymentButton /></div>}
                <PaymentsView
                  data={payments}
                  filters={filters}
                  classes={classes.map(c => ({ value: c.name, label: c.name }))}
                  bursaryTypes={bursaryTypes.map(t => ({ value: t.id, label: t.name }))}
                  periods={periodOptions(periods)}
                />
              </>
            ),
          },
          { value: 'group', label: 'Group', content: <Suspense fallback={<PageSkeleton rows={4} />}><GroupPanel staff={staff} /></Suspense> },
        ]}
      />
    </section>
  )
}
