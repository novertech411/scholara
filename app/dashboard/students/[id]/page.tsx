import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { StudentProfile } from '@/components/students/student-profile'
import { StudentProfileHeader } from '@/components/students/student-profile-header'
import { findStudent, students } from '@/lib/data/students'

type Props = { params: Promise<{ id: string }> }

export function generateStaticParams() {
  return students.map(s => ({ id: s.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const student = findStudent((await params).id)
  return { title: student ? `${student.name} · Students` : 'Student not found' }
}

export default async function StudentProfilePage({ params }: Props) {
  const student = findStudent((await params).id)
  if (!student) notFound()
  return (
    <section className="page-section">
      <StudentProfileHeader student={student} />
      <StudentProfile student={student} />
    </section>
  )
}
