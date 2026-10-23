import { Plus } from 'lucide-react'
import { EmptyState } from '@/components/shared/empty-state'
import { PageHeading } from '@/components/shared/page-heading'

export default function ReportsPage() {
  return (
    <section className="page-section">
      <PageHeading
        title="Reports"
        description="This workspace is ready for your school finance workflow."
        actions={<button className="primary-button"><Plus /> Create new</button>}
      />
      <EmptyState title="Reports workspace" description="Configure this area using the same connected school finance records." />
    </section>
  )
}
