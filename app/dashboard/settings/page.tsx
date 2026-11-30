import { BursarySettings } from '@/components/bursaries/bursary-settings'
import { PageHeading } from '@/components/shared/page-heading'
import { requireStaffOrDemo } from '@/lib/auth'
import { getDemoBursaryTypes, getDemoFeeItemOptions, listBursaryTypes, listFeeItemOptions } from '@/lib/bursaries/queries'
import { staffCan } from '@/lib/permissions'
import '@/components/groups/groups.css'
import '@/components/students/student-profile.css'

export default async function SettingsPage() {
  const staff = await requireStaffOrDemo()
  const canManage = staffCan(staff, 'manageBursaryTypes')
  const [types, feeItems] = staff
    ? await Promise.all([listBursaryTypes(staff.schoolId), canManage ? listFeeItemOptions(staff.schoolId) : []])
    : [getDemoBursaryTypes(), getDemoFeeItemOptions()]

  return (
    <section className="page-section">
      <PageHeading title="Settings" description="School-wide setup for fees and discounts." />
      <BursarySettings types={types} feeItems={feeItems} canManage={canManage} />
    </section>
  )
}
