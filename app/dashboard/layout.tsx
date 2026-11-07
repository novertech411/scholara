import { AppShell } from '@/components/layout/app-shell'
import type { ShellUser } from '@/components/layout/shell-user'
import { requireStaffOrDemo } from '@/lib/auth'
import { currentUser } from '@/lib/data/school'
import { roleLabels } from '@/lib/permissions'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const staff = await requireStaffOrDemo()
  const user: ShellUser = staff ? { name: staff.name, initials: staff.initials, role: roleLabels[staff.role], shortRole: roleLabels[staff.role] } : currentUser
  return <AppShell user={user}>{children}</AppShell>
}
