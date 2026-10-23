import Link from 'next/link'
import { ArrowLeft, Pencil } from 'lucide-react'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'
import { EnrollmentBadge } from '@/components/students/enrollment-badge'
import type { StudentRecord } from '@/lib/types'

export function StudentProfileHeader({ student }: { student: StudentRecord }) {
  return (
    <>
      <Link href="/dashboard/students" className="back-link">
        <ArrowLeft /> Back to Students
      </Link>
      <div className="profile-header">
        <div>
          <h2>{student.name}</h2>
          <div className="profile-meta">
            <span>{student.admission}</span>
            <span aria-hidden="true">·</span>
            <span>{student.className}</span>
            <span aria-hidden="true">·</span>
            <EnrollmentBadge status={student.enrollmentStatus} />
          </div>
        </div>
        <div className="profile-actions">
          <RecordPaymentButton />
          {/* The Edit Student form is a separate task; this button is a placeholder until then. */}
          <button className="secondary-button">
            <Pencil /> Edit Student
          </button>
        </div>
      </div>
    </>
  )
}
