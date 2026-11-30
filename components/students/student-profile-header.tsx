import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { BursaryTag } from '@/components/bursaries/bursary-tag'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'
import { EditStudentButton } from '@/components/students/edit-student-button'
import { EnrollmentBadge } from '@/components/students/enrollment-badge'
import type { StudentFormValues } from '@/lib/students/types'
import type { BursaryTag as Bursary, ClassOption, StudentRecord } from '@/lib/types'

type Props = {
  student: StudentRecord
  form: StudentFormValues
  classes: ClassOption[]
  bursary: Bursary | null
  canRecord: boolean
  canEdit: boolean
}

export function StudentProfileHeader({ student, form, classes, bursary, canRecord, canEdit }: Props) {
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
            {bursary && <BursaryTag bursary={bursary} />}
          </div>
        </div>
        <div className="profile-actions">
          {canRecord && <RecordPaymentButton studentId={student.id} />}
          {canEdit && <EditStudentButton studentId={student.id} form={form} classes={classes} />}
        </div>
      </div>
    </>
  )
}
