import { AppShell } from '@/components/layout/app-shell'
import type { ShellUser } from '@/components/layout/shell-user'
import { requireStaffOrDemo } from '@/lib/auth'
import { currentUser } from '@/lib/data/school'
import { getDemoPeriods, getPeriods } from '@/lib/periods'
import { roleLabels } from '@/lib/permissions'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaffOrDemo()
  const user: ShellUser = staff ? { name: staff.name, initials: staff.initials, role: roleLabels[staff.role], shortRole: roleLabels[staff.role] } : currentUser
  const periods = staff ? await getPeriods(staff.schoolId) : getDemoPeriods()
  return <AppShell user={user} periods={periods}>{children}</AppShell>
}
