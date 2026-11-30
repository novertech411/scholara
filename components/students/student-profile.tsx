'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { StudentBursaryCard } from '@/components/bursaries/student-bursary-card'
import { Tabs } from '@/components/shared/tabs'
import { useAcademicPeriod } from '@/components/providers/academic-period-provider'
import { FeeAdjustmentModal } from '@/components/students/fee-adjustment-modal'
import { StudentAcademicHistory } from '@/components/students/student-academic-history'
import { StudentOverview } from '@/components/students/student-overview'
import { StudentPaymentHistory } from '@/components/students/student-payment-history'
import { StudentSummaryCards } from '@/components/students/student-summary-cards'
import type { BursaryType } from '@/lib/bursaries/types'
import { naira } from '@/lib/format'
import { getEnrollmentHistory, getStudentFeeBreakdown } from '@/lib/student-finance'
import type { StudentProfileData } from '@/lib/students/types'
import type { FeeAdjustment } from '@/lib/types'
import './student-profile.css'

type Props = {
  data: StudentProfileData
  /** Demo mode cannot save, so new adjustments live in memory until the page reloads. */
  demo: boolean
  canAdjust: boolean
  canAssignBursary: boolean
  /** Offered when assigning a bursary. Empty for roles that cannot assign one. */
  bursaryTypes: BursaryType[]
  viewerName?: string
}

/** Summary cards + tabs for the school's current term. Other terms are in the history tabs. */
export function StudentProfile({ data: loaded, demo, canAdjust, canAssignBursary, bursaryTypes, viewerName }: Props) {
  const { session, term } = useAcademicPeriod()
  const [localAdjustments, setLocalAdjustments] = useState<FeeAdjustment[]>([])
  const [adjusting, setAdjusting] = useState(false)
  const [notice, setNotice] = useState('')
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  const data = useMemo(() => ({ ...loaded, adjustments: [...loaded.adjustments, ...localAdjustments] }), [loaded, localAdjustments])
  const { student, payments: allPayments, enrollments, sessions, current } = data

  const breakdown = useMemo(() => getStudentFeeBreakdown(data, session, term), [data, session, term])
  const history = useMemo(() => getEnrollmentHistory(data), [data])
  const termPayments = allPayments.filter(p => p.session === session && p.term === term)
  const otherPayments = allPayments.filter(p => !(p.session === session && p.term === term))
  const paid = termPayments.reduce((sum, p) => sum + p.amount, 0)
  const totalFees = breakdown?.total ?? 0

  const showNotice = (text: string) => {
    setNotice(text)
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setNotice(''), 5000)
  }

  const onSaved = (adjustment: FeeAdjustment) => {
    if (demo) setLocalAdjustments(list => [...list, adjustment])
    setAdjusting(false)
    showNotice(`${adjustment.type} of ${naira(adjustment.amount)} saved for ${adjustment.term}, ${adjustment.session}. Balances are updated.`)
  }

  const bursaryCard = (
    <StudentBursaryCard
      student={student}
      bursary={data.bursary}
      group={data.group}
      currentTermBursary={data.termBursaries.find(b => b.session === current?.session && b.term === current?.term) ?? null}
      current={current}
      types={bursaryTypes}
      canAssign={canAssignBursary}
      onNotice={showNotice}
    />
  )

  return (
    <div className="student-profile">
      {notice && <div className="profile-notice" role="status"><Check /> {notice}</div>}
      <StudentSummaryCards totalFees={totalFees} adjustmentTotal={breakdown?.adjustmentTotal ?? 0} paid={paid} outstanding={Math.max(totalFees - paid, 0)} payments={termPayments} />
      <Tabs
        label="Student details"
        items={[
          {
            value: 'overview',
            label: 'Overview',
            content: <StudentOverview student={student} breakdown={breakdown} paid={paid} session={session} term={term} onAddAdjustment={canAdjust ? () => setAdjusting(true) : undefined} aside={bursaryCard} />,
          },
          {
            value: 'payments',
            label: 'Payment History',
            content: <StudentPaymentHistory student={student} payments={termPayments} otherPayments={otherPayments} allPayments={allPayments} session={session} term={term} sessions={sessions} generatedBy={viewerName} />,
          },
          {
            value: 'academic',
            label: 'Academic History',
            content: <StudentAcademicHistory history={history} currentSession={current?.session} />,
          },
        ]}
      />
      {adjusting && (
        <FeeAdjustmentModal
          student={student}
          enrollments={enrollments}
          feeItems={data.feeItems}
          sessions={sessions}
          session={breakdown ? session : (current?.session ?? session)}
          term={term}
          demo={demo}
          onClose={() => setAdjusting(false)}
          onSaved={onSaved}
        />
      )}
    </div>
  )
}
