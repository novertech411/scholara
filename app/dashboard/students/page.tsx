import { StudentsView } from '@/components/students/students-view'
import { requireStaffOrDemo } from '@/lib/auth'
import { staffCan } from '@/lib/permissions'
import { listDemoStudents } from '@/lib/students/demo'
import { listStudents } from '@/lib/students/queries'

type Props = { searchParams: Promise<{ q?: string; class?: string; status?: string; page?: string; add?: string }> }

export default async function StudentsPage({ searchParams }: Props) {
  const [params, staff] = await Promise.all([searchParams, requireStaffOrDemo()])
  const filters = {
    q: params.q ?? '',
    className: params.class ?? '',
    status: params.status ?? '',
    page: Math.max(Number.parseInt(params.page ?? '', 10) || 1, 1),
  }
  const data = staff ? await listStudents(staff.schoolId, filters) : listDemoStudents(filters)
  const canManage = staffCan(staff, 'manageStudents')
  return <StudentsView data={data} filters={filters} canManage={canManage} openAdd={canManage && params.add === '1'} />
}
