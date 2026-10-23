import { StudentsView } from '@/components/students/students-view'

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams
  return <StudentsView key={q} initialQuery={q} />
}
