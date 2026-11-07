import { DatabaseZap } from 'lucide-react'
import { EmptyState } from '@/components/shared/empty-state'

/** Shown in demo mode, where there is no database for groups to live in. */
export function GroupsSetupNotice() {
  return <EmptyState icon={<DatabaseZap />} title="Groups need the school database" description="Family and group payments are saved in Supabase. Connect the database and sign in with a staff account to use them." />
}
