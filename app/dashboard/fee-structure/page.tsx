import { FeeStructureView } from '@/components/fee-structure/fee-structure-view'
import { PageHeading } from '@/components/shared/page-heading'

export default function FeeStructurePage() {
  return (
    <section className="page-section">
      <PageHeading title="Fee Structure" description="Manage categories, class assignments, sessions and academic terms. Changes apply to future balances only." />
      <FeeStructureView />
    </section>
  )
}
