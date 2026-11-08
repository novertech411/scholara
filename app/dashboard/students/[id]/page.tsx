import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { StudentProfile } from '@/components/students/student-profile'
import { StudentProfileHeader } from '@/components/students/student-profile-header'
import { requireStaffOrDemo } from '@/lib/auth'
import { isUuid } from '@/lib/groups/queries'
import { staffCan } from '@/lib/permissions'
import { demoClassOptions, getDemoStudentProfile } from '@/lib/students/demo'
import { getStudentProfile, listClassOptions } from '@/lib/students/queries'

type Props = { params: Promise<{ id: string }> }

const loadProfile = cache(async (id: string) => {
  const staff = await requireStaffOrDemo()
  if (!staff) return getDemoStudentProfile(id)
  return isUuid(id) ? getStudentProfile(staff.schoolId, id) : null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await loadProfile((await params).id)
  return { title: profile ? `${profile.student.name} · Students` : 'Student not found' }
}

export default async function StudentProfilePage({ params }: Props) {
  const { id } = await params
  const staff = await requireStaffOrDemo()
  const [profile, classes] = await Promise.all([loadProfile(id), staff ? listClassOptions(staff.schoolId) : demoClassOptions])
  if (!profile) notFound()
  return (
    <section className="page-section">
      <StudentProfileHeader student={profile.student} form={profile.form} classes={classes} canRecord={staffCan(staff, 'recordPayments')} canEdit={staffCan(staff, 'manageStudents')} />
      <StudentProfile data={profile} demo={!staff} canAdjust={staffCan(staff, 'addAdjustments')} viewerName={staff?.name} />
    </section>
  )
}
