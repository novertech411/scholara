import Link from 'next/link'
import { ChevronRight, CircleDollarSign, FileText, Receipt, Users, WalletCards } from 'lucide-react'
import { CollectionsChart } from '@/components/dashboard/collections-chart'
import { DashboardSearch } from '@/components/dashboard/dashboard-search'
import { FeeProgressCard } from '@/components/dashboard/fee-progress-card'
import { OverviewHeading } from '@/components/dashboard/overview-heading'
import { QuickActions } from '@/components/dashboard/quick-actions'
import { PaymentTable } from '@/components/payments/payment-table'
import { Card } from '@/components/shared/card'
import { StatCard } from '@/components/shared/stat-card'
import { OutstandingList } from '@/components/students/outstanding-list'
import { requireStaffOrDemo } from '@/lib/auth'
import { getDashboard, getDemoDashboard } from '@/lib/dashboard/queries'
import { currentUser } from '@/lib/data/school'
import { naira } from '@/lib/format'
import { staffCan } from '@/lib/permissions'

const plural = (count: number, word: string) => `${count.toLocaleString('en-NG')} ${word}${count === 1 ? '' : 's'}`

export default async function DashboardPage() {
  const staff = await requireStaffOrDemo()
  const data = staff ? await getDashboard(staff.schoolId) : getDemoDashboard()
  const firstName = staff ? staff.name.split(' ')[0] : currentUser.firstName
  const canRecord = staffCan(staff, 'recordPayments')
  const canAddStudent = staffCan(staff, 'manageStudents')
  const enrolled = data.fullyPaid + data.studentsOwing
  const fullyPaidPercent = enrolled ? Math.round((data.fullyPaid / enrolled) * 100) : 0
  const periodLabel = data.period ? `${data.period.term}, ${data.period.session}` : 'No current term set'

  return (
    <div className="dashboard-page">
      <OverviewHeading firstName={firstName} term={data.period?.term ?? null} canRecord={canRecord} canAddStudent={canAddStudent} />
      <DashboardSearch />
      <div className="stat-grid">
        <StatCard icon={<Users />} label="Total Students" value={data.totalStudents.toLocaleString('en-NG')} note="Active students" tone="lavender" />
        <StatCard icon={<CircleDollarSign />} label="Collected This Term" value={naira(data.collectedTerm)} note={periodLabel} tone="blue" />
        <StatCard icon={<Receipt />} label="Collected Today" value={naira(data.todayTotal)} note={`${plural(data.todayCount, 'payment')} recorded`} tone="mint" />
        <StatCard icon={<WalletCards />} label="Outstanding Fees" value={naira(data.outstanding)} note={`Across ${plural(data.studentsOwing, 'student')}`} tone="peach" />
        <StatCard icon={<FileText />} label="Students Fully Paid" value={data.fullyPaid.toLocaleString('en-NG')} note={`${fullyPaidPercent}% of enrolled students`} tone="lavender" />
      </div>
      <div className="summary-note">Today: {plural(data.todayCount, 'payment')} received totaling {naira(data.todayTotal)}. {plural(data.studentsOwing, 'student')} still {data.studentsOwing === 1 ? 'has' : 'have'} outstanding fees.</div>
      <div className="dashboard-columns">
        <div className="left-stack">
          <CollectionsChart data={data.daily} monthLabel={data.monthLabel} />
          <Card
            className="recent-card"
            title="Recent payments"
            description="Latest fee records entered by your team"
            action={<Link href="/dashboard/payments" className="link-button">View all payments <ChevronRight /></Link>}
          >
            {data.recent.length ? <PaymentTable payments={data.recent} compact /> : <p className="field-hint">No payments recorded yet.</p>}
          </Card>
        </div>
        <aside className="right-stack">
          <FeeProgressCard collected={data.collectedTerm} target={data.assigned} percent={data.percentCollected} />
          <Card
            className="outstanding-card"
            title="Outstanding fees"
            description="Students needing follow-up"
            action={<Link href="/dashboard/students" className="link-button">View all</Link>}
          >
            {data.owing.length ? <OutstandingList students={data.owing} /> : <p className="field-hint">No student owes anything this term.</p>}
          </Card>
          <QuickActions canRecord={canRecord} canAddStudent={canAddStudent} />
        </aside>
      </div>
    </div>
  )
}
