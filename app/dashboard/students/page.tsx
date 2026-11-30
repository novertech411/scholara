import { StudentsView } from '@/components/students/students-view'
import { requireStaffOrDemo } from '@/lib/auth'
import { staffCan } from '@/lib/permissions'
import { listDemoStudents } from '@/lib/students/demo'
import { listStudents } from '@/lib/students/queries'
import { readStudentFilters } from '@/lib/students/types'

type Props = { searchParams: Promise<Record<string, string | undefined>> }

export default async function StudentsPage({ searchParams }: Props) {
  const [params, staff] = await Promise.all([searchParams, requireStaffOrDemo()])
  const filters = readStudentFilters(params)
  const data = staff ? await listStudents(staff.schoolId, filters) : listDemoStudents(filters)
  const canManage = staffCan(staff, 'manageStudents')
  return <StudentsView data={data} filters={filters} canManage={canManage} openAdd={canManage && params.add === '1'} />
}
