import Link from 'next/link'
import { PageHeading } from '@/components/shared/page-heading'
import { RecordPaymentButton } from '@/components/payments/record-payment-button'

type Props = { firstName: string; term: string | null; canRecord: boolean; canAddStudent: boolean }

export function OverviewHeading({ firstName, term, canRecord, canAddStudent }: Props) {
  return (
    <PageHeading
      title={`Good morning, ${firstName}`}
      description={term ? `Here's an overview of your school's finances for ${term}.` : `Here's an overview of your school's finances.`}
      actions={
        <>
          {canAddStudent && <Link href="/dashboard/students?add=1" className="secondary-button">Add Student</Link>}
          {canRecord && <RecordPaymentButton />}
        </>
      }
    />
  )
}
