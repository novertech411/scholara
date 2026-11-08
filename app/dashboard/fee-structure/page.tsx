import { FeeStructureView } from '@/components/fee-structure/fee-structure-view'
import { PageHeading } from '@/components/shared/page-heading'
import { requireStaffOrDemo } from '@/lib/auth'
import { getDemoFeeStructure, getFeeStructure } from '@/lib/fee-structure/queries'
import { staffCan } from '@/lib/permissions'

export default async function FeeStructurePage() {
  const staff = await requireStaffOrDemo()
  const data = staff ? await getFeeStructure(staff.schoolId) : getDemoFeeStructure()
  return (
    <section className="page-section">
      <PageHeading title="Fee Structure" description="Manage categories, class assignments, sessions and academic terms. Changes apply to future balances only." />
      <FeeStructureView data={data} canEdit={staffCan(staff, 'manageFeeStructure')} />
    </section>
  )
}
