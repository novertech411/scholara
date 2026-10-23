'use client'

import Link from 'next/link'
import { PageHeading } from '@/components/shared/page-heading'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'
import { useAcademicPeriod } from '@/components/providers/academic-period-provider'
import { currentUser } from '@/lib/data/school'

export function OverviewHeading() {
  const { term } = useAcademicPeriod()
  return (
    <PageHeading
      title={`Good morning, ${currentUser.firstName}`}
      description={`Here's an overview of your school's finances for ${term}.`}
      actions={
        <>
          <Link href="/dashboard/students" className="secondary-button">Add Student</Link>
          <RecordPaymentButton />
        </>
      }
    />
  )
}
