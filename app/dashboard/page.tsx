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
import { dailyCollections, payments } from '@/lib/data/payments'
import { studentsWithBalance, totalCollected, totalOutstanding } from '@/lib/data/students'
import { naira } from '@/lib/format'

export default function DashboardPage() {
  return (
    <div className="dashboard-page">
      <OverviewHeading />
      <DashboardSearch />
      <div className="stat-grid">
        <StatCard icon={<Users />} label="Total Students" value="248" note="12 new this term" tone="lavender" />
        <StatCard icon={<CircleDollarSign />} label="Collected This Term" value={naira(totalCollected)} note="+8.4% from last term" tone="blue" />
        <StatCard icon={<Receipt />} label="Collected Today" value="₦150,000" note="4 payments recorded" tone="mint" />
        <StatCard icon={<WalletCards />} label="Outstanding Fees" value={naira(totalOutstanding)} note="Across 62 students" tone="peach" />
        <StatCard icon={<FileText />} label="Students Fully Paid" value="186" note="75% of all students" tone="lavender" />
      </div>
      <div className="summary-note">Today: 4 payments received totaling ₦150,000. 62 students still have outstanding fees.</div>
      <div className="dashboard-columns">
        <div className="left-stack">
          <CollectionsChart data={dailyCollections} />
          <Card
            className="recent-card"
            title="Recent payments"
            description="Latest fee records entered by your team"
            action={<Link href="/dashboard/payments" className="link-button">View all payments <ChevronRight /></Link>}
          >
            <PaymentTable payments={payments.slice(0, 4)} compact />
          </Card>
        </div>
        <aside className="right-stack">
          <FeeProgressCard collected={totalCollected} target={42_000_000} percent={68} />
          <Card
            className="outstanding-card"
            title="Outstanding fees"
            description="Students needing follow-up"
            action={<Link href="/dashboard/students" className="link-button">View all</Link>}
          >
            <OutstandingList students={studentsWithBalance.slice(0, 4)} />
          </Card>
          <QuickActions />
        </aside>
      </div>
    </div>
  )
}
