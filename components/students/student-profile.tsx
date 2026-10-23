'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { Tabs } from '@/components/shared/tabs'
import { useAcademicPeriod } from '@/components/providers/academic-period-provider'
import { FeeAdjustmentModal } from '@/components/students/fee-adjustment-modal'
import { StudentAcademicHistory } from '@/components/students/student-academic-history'
import { StudentOverview } from '@/components/students/student-overview'
import { StudentPaymentHistory } from '@/components/students/student-payment-history'
import { StudentSummaryCards } from '@/components/students/student-summary-cards'
import { enrollments } from '@/lib/data/enrollments'
import { feeAdjustments } from '@/lib/data/fee-adjustments'
import { currentPeriod } from '@/lib/data/school'
import { getEnrollmentHistory, getStudentFeeBreakdown, getStudentPayments } from '@/lib/student-finance'
import type { FeeAdjustment, StudentRecord } from '@/lib/types'
import './student-profile.css'

/** Summary cards + tabs. Follows the session/term picked in the top bar. */
export function StudentProfile({ student }: { student: StudentRecord }) {
  const { session, term } = useAcademicPeriod()
  // Demo mode: new adjustments live in memory only and reset on reload.
  const [adjustments, setAdjustments] = useState<FeeAdjustment[]>(feeAdjustments)
  const [adjusting, setAdjusting] = useState(false)
  const [notice, setNotice] = useState('')
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(noticeTimer.current), [])

  const breakdown = useMemo(() => getStudentFeeBreakdown(student, session, term, adjustments), [student, session, term, adjustments])
  const history = useMemo(() => getEnrollmentHistory(student, adjustments), [student, adjustments])
  const allPayments = getStudentPayments(student.id)
  const termPayments = allPayments.filter(p => p.session === session && p.term === term)
  const otherPayments = allPayments.filter(p => !(p.session === session && p.term === term))
  const paid = termPayments.reduce((sum, p) => sum + p.amount, 0)
  const totalFees = breakdown?.total ?? 0

  const saveAdjustment = (adjustment: FeeAdjustment) => {
    setAdjustments(list => [...list, adjustment])
    setAdjusting(false)
    setNotice(`${adjustment.type} of ₦${adjustment.amount.toLocaleString('en-NG')} saved for ${adjustment.term}, ${adjustment.session}. Balances are updated.`)
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setNotice(''), 5000)
  }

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
            content: <StudentOverview student={student} breakdown={breakdown} paid={paid} session={session} term={term} onAddAdjustment={() => setAdjusting(true)} />,
          },
          {
            value: 'payments',
            label: 'Payment History',
            content: <StudentPaymentHistory student={student} payments={termPayments} otherPayments={otherPayments} allPayments={allPayments} session={session} term={term} />,
          },
          {
            value: 'academic',
            label: 'Academic History',
            content: <StudentAcademicHistory history={history} currentSession={currentPeriod.session} />,
          },
        ]}
      />
      {adjusting && (
        <FeeAdjustmentModal
          student={student}
          enrollments={enrollments.filter(e => e.studentId === student.id)}
          session={breakdown ? session : currentPeriod.session}
          term={term}
          onClose={() => setAdjusting(false)}
          onSave={saveAdjustment}
        />
      )}
    </div>
  )
}
